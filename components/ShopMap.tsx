"use client";

import { useEffect, useRef, useState } from "react";
import { preconnect } from "react-dom";
import type { Map as MLMap, Marker as MLMarker } from "maplibre-gl";
import { LogoMark } from "./Logo";
import OpenBadge from "./OpenBadge";
import Skyline from "./Skyline";
import { IconChat, IconClock, IconPhone, IconPin } from "./icons";
import { directionLinks, distanceKm, type LatLng } from "@/lib/geo";

/**
 * Interactive 3D map of the shop: MapLibre GL with OpenFreeMap vector tiles
 * (free, no API key, © OpenMapTiles © OpenStreetMap contributors).
 * - Loads only when the section comes near the screen.
 * - Flies in from the city to a tilted 3D street view the first time it is seen.
 * - Page scroll is never hijacked: zoom with Ctrl/⌘ + scroll, or two fingers on phones.
 * - "How far am I?" shows the visitor's position and the straight-line distance.
 */
const STYLE = "https://tiles.openfreemap.org/styles/positron";
const CLOSE_VIEW = { zoom: 16.6, pitch: 58, bearing: -28 };

type Phase = "idle" | "loading" | "ready" | "error";

export default function ShopMap({
  name,
  address,
  hours,
  phone,
  whatsapp,
  pin,
}: {
  name: string;
  address: string;
  hours: string;
  phone: string;
  whatsapp: string;
  pin: LatLng;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const mapEl = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MLMap | null>(null);
  const youRef = useRef<MLMarker | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [locating, setLocating] = useState(false);
  const [distance, setDistance] = useState<string | null>(null);
  const [hint, setHint] = useState(false);
  const links = directionLinks(pin);
  // Open the connection to the tile server early so the map is ready sooner.
  preconnect("https://tiles.openfreemap.org", { crossOrigin: "anonymous" });

  useEffect(() => {
    const wrap = wrapRef.current;
    const el = mapEl.current;
    if (!wrap || !el) return;
    let cancelled = false;
    let flown = false;
    let flyTimer: number | undefined;
    // "Scrolling has paused" = not a single scroll event during a whole quiet window. Counting events
    // (rather than comparing timestamps) also holds on slow phones where one frame can take 300ms+.
    let scrollCount = 0;
    const onScroll = () => {
      scrollCount++;
    };
    const QUIET_MS = 400;
    const whenScrollPauses = (fn: () => void, setTimer: (id: number) => void) => {
      const seen = scrollCount;
      setTimer(
        window.setTimeout(() => {
          if (cancelled) return;
          if (scrollCount === seen) fn();
          else whenScrollPauses(fn, setTimer);
        }, QUIET_MS),
      );
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    let seenIo: IntersectionObserver | null = null;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const start = async () => {
      setPhase("loading");
      try {
        const [ml] = await Promise.all([import("maplibre-gl"), import("maplibre-gl/dist/maplibre-gl.css")]);
        if (cancelled) return;
        ml.setWorkerUrl("/vendor/maplibre-gl-worker.js");

        const map = new ml.Map({
          container: el,
          style: STYLE,
          center: [pin.lng, pin.lat],
          zoom: reduce ? CLOSE_VIEW.zoom : 12.2,
          pitch: reduce ? CLOSE_VIEW.pitch : 0,
          bearing: reduce ? CLOSE_VIEW.bearing : 0,
          maxPitch: 70,
          pixelRatio: Math.min(window.devicePixelRatio || 1, 2), // 3x phones: 2x is sharp enough, far less GPU work
          cooperativeGestures: true,
          attributionControl: { compact: true },
        });
        mapRef.current = map;
        // On wide screens the info card covers the left of the map: keep the pin in the open area.
        const pad = () => map.setPadding({ top: 40, bottom: 0, right: 0, left: el.clientWidth > 760 ? 370 : 0 });
        pad();
        map.on("resize", pad);
        map.addControl(new ml.NavigationControl({ visualizePitch: true }), "top-right");

        // Custom MSKM pin
        const pinEl = document.createElement("div");
        pinEl.className = "shop-pin";
        pinEl.innerHTML = `<span class="shop-pin-pulse"></span><span class="shop-pin-pulse d2"></span><span class="shop-pin-head"></span><span class="shop-pin-label">${escapeHtml(name)}</span>`;
        new ml.Marker({ element: pinEl, anchor: "bottom" }).setLngLat([pin.lng, pin.lat]).addTo(map);
        const logo = document.getElementById("shop-pin-logo");
        if (logo) {
          const clone = logo.cloneNode(true) as HTMLElement;
          clone.removeAttribute("id");
          pinEl.querySelector(".shop-pin-head")?.appendChild(clone);
        }

        map.on("load", () => {
          if (cancelled) return;
          // 3D buildings, tinted in the site's navy, and a softer water colour
          if (!map.getLayer("mskm-3d")) {
            map.addLayer(
              {
                id: "mskm-3d",
                type: "fill-extrusion",
                source: "openmaptiles",
                "source-layer": "building",
                minzoom: 14,
                paint: {
                  "fill-extrusion-color": ["interpolate", ["linear"], ["coalesce", ["get", "render_height"], 0], 0, "#dfe3f5", 60, "#bcc4ec", 200, "#8f9be0"],
                  "fill-extrusion-height": ["coalesce", ["get", "render_height"], 6],
                  "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
                  "fill-extrusion-opacity": 0.85,
                },
              },
              map.getLayer("highway-name-path") ? "highway-name-path" : undefined,
            );
          }
          if (map.getLayer("water")) map.setPaintProperty("water", "fill-color", "#c9dcf5");
          if (map.getLayer("park")) map.setPaintProperty("park", "fill-color", "#dcefdc");
          setPhase("ready");
        });
        map.on("error", (e) => {
          // A failed tile is harmless; only a style that never loads is fatal.
          if (!map.isStyleLoaded() && !map.loaded()) {
            console.warn("Map failed to load", e.error);
            if (!cancelled) setPhase((p) => (p === "ready" ? p : "error"));
          }
        });
        map.on("cooperativegestureprevented", () => {
          setHint(true);
          window.setTimeout(() => setHint(false), 1600);
        });

        // Cinematic fly-in the first time the map is well in view. It renders 3D buildings every frame
        // for ~4s, so it waits until the visitor pauses scrolling (it used to start mid-scroll and fight
        // the page for the main thread), and jumps to the end if they scroll away mid-flight.
        if (!reduce) {
          let inView = false;
          const tryFly = () => {
            window.clearTimeout(flyTimer);
            if (flown || !inView || cancelled) return;
            whenScrollPauses(fly, (id) => (flyTimer = id));
          };
          const fly = () => {
            if (flown || !inView || cancelled) return;
            flown = true;
            const go = () => map.flyTo({ center: [pin.lng, pin.lat], ...CLOSE_VIEW, duration: 4200, curve: 1.3, essential: true });
            if (map.loaded()) go();
            else map.once("load", go);
          };
          seenIo = new IntersectionObserver(
            (entries) => {
              inView = entries.some((e) => e.isIntersecting);
              if (inView) tryFly();
              else if (flown && map.isMoving()) {
                map.stop();
                map.jumpTo({ center: [pin.lng, pin.lat], ...CLOSE_VIEW });
              }
            },
            { threshold: 0.45 },
          );
          seenIo.observe(wrap);
        }
      } catch (err) {
        console.warn("Map unavailable", err);
        if (!cancelled) setPhase("error");
      }
    };

    // Creating the map (WebGL context, shaders, first tiles) is the heaviest thing on the page. Doing it
    // the moment the section came near meant doing it mid-scroll, which made scrolling stutter. Now it
    // waits for a pause in scrolling and an idle moment; the skyline placeholder shows until then.
    let startTimer: number | undefined;
    let idleId: number | undefined;
    const startWhenIdle = () => {
      window.clearTimeout(startTimer);
      if (cancelled) return;
      whenScrollPauses(
        () => {
          if ("requestIdleCallback" in window) idleId = window.requestIdleCallback(() => start(), { timeout: 800 });
          else start();
        },
        (id) => (startTimer = id),
      );
    };
    const nearIo = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          nearIo.disconnect();
          startWhenIdle();
        }
      },
      { rootMargin: "400px 0px" },
    );
    nearIo.observe(wrap);

    return () => {
      cancelled = true;
      window.clearTimeout(flyTimer);
      window.clearTimeout(startTimer);
      if (idleId !== undefined) window.cancelIdleCallback(idleId);
      window.removeEventListener("scroll", onScroll);
      nearIo.disconnect();
      seenIo?.disconnect();
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [pin.lat, pin.lng, name]);

  const recenter = () => {
    mapRef.current?.flyTo({ center: [pin.lng, pin.lat], ...CLOSE_VIEW, duration: 1600, essential: true });
  };

  const locate = () => {
    const map = mapRef.current;
    if (!map || !navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        setLocating(false);
        const you = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        const km = distanceKm(you, pin);
        setDistance(km < 1 ? `${Math.round(km * 1000)} m away` : `${km.toFixed(km < 10 ? 1 : 0)} km away`);
        const ml = await import("maplibre-gl");
        const dot = document.createElement("div");
        dot.className = "you-dot";
        youRef.current?.remove();
        youRef.current = new ml.Marker({ element: dot }).setLngLat([you.lng, you.lat]).addTo(map);
        if (km > 300) {
          map.flyTo({ center: [pin.lng, pin.lat], zoom: 5, pitch: 0, bearing: 0 });
        } else {
          const b = new ml.LngLatBounds([you.lng, you.lat], [you.lng, you.lat]).extend([pin.lng, pin.lat]);
          map.fitBounds(b, { padding: { top: 90, bottom: 190, left: 60, right: 60 }, pitch: 40, maxZoom: 16, duration: 1800 });
        }
      },
      () => {
        setLocating(false);
        setDistance("Location not shared");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  return (
    <div className={`shop-map is-${phase}`} ref={wrapRef}>
      {/* Logo template cloned into the map pin */}
      <div hidden>
        <span id="shop-pin-logo">
          <LogoMark size={30} />
        </span>
      </div>

      <div className="shop-map-canvas" ref={mapEl} />

      {phase !== "ready" && (
        <div className="shop-map-cover" aria-hidden={phase !== "error"}>
          <Skyline className="map-skyline" />
          {phase === "error" ? (
            <span className="shop-map-msg">
              <IconPin /> Map could not load. Use the directions buttons below.
            </span>
          ) : (
            <span className="shop-map-msg">
              <i className="map-spinner" /> Loading map…
            </span>
          )}
        </div>
      )}

      <div className={`shop-map-hint ${hint ? "show" : ""}`} aria-hidden="true">
        Use Ctrl / ⌘ + scroll to zoom · two fingers on phones
      </div>

      {phase === "ready" && (
        <div className="shop-map-tools">
          <button type="button" onClick={recenter}>
            <IconPin /> Shop
          </button>
          <button type="button" onClick={locate} disabled={locating}>
            <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <circle cx="12" cy="12" r="3.2" />
              <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
              <circle cx="12" cy="12" r="7.5" />
            </svg>
            {locating ? "Locating…" : "How far am I?"}
          </button>
        </div>
      )}

      <div className="shop-map-card">
        <div className="smc-top">
          <span className="smc-logo" aria-hidden="true">
            <LogoMark size={44} />
          </span>
          <div className="smc-text">
            <strong>{name}</strong>
            <span>Money changer</span>
          </div>
          {distance && <span className="smc-distance">{distance}</span>}
        </div>
        {hours && <OpenBadge hours={hours} />}
        <ul className="smc-list">
          {address && (
            <li>
              <IconPin /> <span>{address}</span>
            </li>
          )}
          {hours && (
            <li>
              <IconClock /> <span>{hours}</span>
            </li>
          )}
          {phone && (
            <li>
              <IconPhone /> <a href={`tel:${phone.replace(/\s/g, "")}`}>{phone}</a>
            </li>
          )}
        </ul>
        <div className="smc-go-label">Get directions with</div>
        <div className="smc-go" role="group" aria-label="Get directions">
          <a href={links.google} target="_blank" rel="noopener noreferrer" className="go-google">
            <i aria-hidden="true" /> Google Maps
          </a>
          <a href={links.waze} target="_blank" rel="noopener noreferrer" className="go-waze">
            <i aria-hidden="true" /> Waze
          </a>
          <a href={links.apple} target="_blank" rel="noopener noreferrer" className="go-apple">
            <i aria-hidden="true" /> Apple Maps
          </a>
        </div>
        {whatsapp && (
          <a className="btn btn-whatsapp btn-sm smc-wa" href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer">
            <IconChat /> Ask us on WhatsApp
          </a>
        )}
      </div>
    </div>
  );
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
