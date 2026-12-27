#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Standalone Architectural Sanctuary Bookshelf HTML generator (Dual Room × Dual Pixel-Locked Lighting × 3D Book-Opening Choreography)."""

from __future__ import annotations
import html
import json


def render_sanctuary_bookshelf_html(
    *,
    series_title: str,
    author_name: str,
    author_x_handle: str,
    author_x_url: str,
    stats_api_url: str,
    episode_count: int,
    total_chars: int,
    sandbox_count: int,
) -> str:
    chars_wan = f"{total_chars / 10000:.1f}" if total_chars else "12.7"
    title_esc = html.escape(f"私人书房 · {series_title} · {author_name}")
    series_esc = html.escape(series_title)
    author_esc = html.escape(author_name)
    handle_esc = html.escape(author_x_handle)
    x_url_esc = html.escape(author_x_url, quote=True)
    api_esc = html.escape(stats_api_url, quote=True)

    meta_json = json.dumps(
        [
            {
                "id": "book01",
                "no": "PLATE 01",
                "title": "熔ける：百亿日元是如何融化在牌桌上的",
                "meta": f"{episode_count or 24} 集 · {chars_wan} 万字 · {sandbox_count or 12} 互动实验 · 点击翻开阅读",
                "live": True,
                "href": "index.html",
            },
            {
                "id": "book02",
                "no": "ARCHIVE 02",
                "title": "未启封档案 · NO. 02（午夜普鲁士蓝亚麻精装）",
                "meta": "火漆封存中 · 即将启封 · 关注 " + author_x_handle + " 第一时间获取",
                "live": False,
                "href": "",
            },
            {
                "id": "book03",
                "no": "ARCHIVE 03",
                "title": "未启封档案 · NO. 03（英伦墨绿亚麻 · 罗盘火漆精装）",
                "meta": "火漆封存中 · 筹备中 · 关注 " + author_x_handle + " 追更新册",
                "live": False,
                "href": "",
            },
            {
                "id": "book04",
                "no": "ARCHIVE 04",
                "title": "未启封档案 · NO. 04（典藏酒褐小牛皮 · 双环丝绳火漆）",
                "meta": "火漆封存中 · 筹备中 · 关注 " + author_x_handle + " 追更新册",
                "live": False,
                "href": "",
            },
        ],
        ensure_ascii=False,
    )

    return f"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<title>{title_esc}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Serif+SC:wght@500;600;700;900&display=swap">
<style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: #060504;
    color: #f4ede2;
    font-family: "Noto Serif SC", "Songti SC", "STZhongsong", Georgia, serif;
    -webkit-font-smoothing: antialiased;
    user-select: none;
  }}

  /* ---------- ASPECT-LOCKED 16:9 ARCHITECTURAL WORLD (Pixel-locked across 1280p / 1440p / 4K!) ---------- */
  .viewport {{
    position: fixed;
    inset: 0;
    overflow: hidden;
    background: #060504;
  }}
  .stage-world {{
    position: absolute;
    left: 50%;
    top: 50%;
    width: 100%;
    height: 100%;
    transform: translate(-50%, -50%);
    will-change: transform;
  }}

  /* 4 Pixel-Locked Real Photographed Lighting Plates */
  .scene-bg {{
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    opacity: 0;
    transition: opacity 0.9s cubic-bezier(0.22, 1, 0.36, 1);
    pointer-events: none;
  }}
  body[data-scene="ginza"][data-light="on"]  .bg-ginza-warm {{ opacity: 1; }}
  body[data-scene="ginza"][data-light="off"] .bg-ginza-dim  {{ opacity: 1; }}
  body[data-scene="tokyo"][data-light="on"]  .bg-tokyo-warm {{ opacity: 1; }}
  body[data-scene="tokyo"][data-light="off"] .bg-tokyo-neon {{ opacity: 1; }}

  /* Distant winter storm ambient sky flash layer (Tokyo Rain only, ultra-subtle!) */
  .storm-flash {{
    position: absolute;
    inset: 0;
    height: 62%;
    background: radial-gradient(ellipse 75% 85% at 52% 24%, rgba(168, 206, 255, 0.32), rgba(110, 155, 220, 0.08) 55%, transparent 100%);
    opacity: 0;
    pointer-events: none;
    z-index: 4;
    mix-blend-mode: screen;
    transition: opacity 0.14s ease-out;
  }}
  .storm-flash.is-flash {{ opacity: 1; }}

  /* Subtle Tokyo Tower red beacon pulse */
  .tower-beacon {{
    position: absolute;
    left: 63.75%;
    top: 2.35%;
    width: 12px;
    height: 12px;
    transform: translate(-50%, -50%);
    border-radius: 50%;
    background: radial-gradient(circle, rgba(255, 84, 54, 0.95) 0%, rgba(255, 68, 42, 0.35) 45%, transparent 72%);
    z-index: 5;
    pointer-events: none;
    opacity: 0;
    animation: beaconPulse 3.6s ease-in-out infinite;
  }}
  body[data-scene="tokyo"] .tower-beacon {{ opacity: 1; }}
  @keyframes beaconPulse {{
    0%, 100% {{ transform: translate(-50%, -50%) scale(0.65); filter: brightness(0.5); }}
    50% {{ transform: translate(-50%, -50%) scale(1.25); filter: brightness(1.4); }}
  }}

  /* Live Refractive Glass Rain Canvas (Strictly over the 45F glass window above the dark stone sill & BEHIND the books!) */
  canvas#rainCanvas {{
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 61.1%;
    z-index: 6;
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.9s ease;
  }}
  body[data-scene="tokyo"] canvas#rainCanvas {{ opacity: 1; }}

  /* Subtle Warm Desk-Lamp Dust Motes (Ginza only) */
  canvas#dustCanvas {{
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    z-index: 6;
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.9s ease;
  }}
  body[data-scene="ginza"] canvas#dustCanvas {{ opacity: 1; }}

  /* Whisky Caustic Shimmer Pulse Overlay (Aligned directly over the Baccarat glass caustic pool!) */
  .caustic-pulse {{
    position: absolute;
    left: 67.5%;
    top: 63%;
    width: 14%;
    height: 22%;
    z-index: 7;
    pointer-events: none;
    border-radius: 50%;
    background: radial-gradient(ellipse at center, rgba(255, 198, 92, 0.42) 0%, rgba(245, 158, 48, 0.14) 48%, transparent 75%);
    mix-blend-mode: screen;
    opacity: 0.16;
    transition: opacity 0.45s ease, transform 0.6s ease;
    animation: causticBreathe 5.5s ease-in-out infinite;
  }}
  body[data-scene="tokyo"] .caustic-pulse {{ left: 74.5%; top: 62%; }}
  .caustic-pulse.is-clink {{
    opacity: 0.85 !important;
    transform: scale(1.18);
  }}
  @keyframes causticBreathe {{
    0%, 100% {{ opacity: 0.12; transform: scale(0.98); }}
    50% {{ opacity: 0.24; transform: scale(1.03); }}
  }}

  /* ---------- INVISIBLE TACTILE HOTSPOTS OVER REAL PHOTOGRAPHED OBJECTS ---------- */
  .room-hotspot {{
    position: absolute;
    z-index: 18;
    background: transparent;
    border: none;
    cursor: pointer;
    border-radius: 14px;
    transition: background 0.25s ease;
  }}
  .room-hotspot:focus-visible {{ outline: 1px solid rgba(235, 194, 122, 0.7); }}
  .hotspot-tip {{
    position: absolute;
    left: 50%;
    top: -10px;
    transform: translate(-50%, -100%) translateY(4px);
    white-space: nowrap;
    padding: 4px 10px;
    border-radius: 999px;
    font-family: "Inter", "PingFang SC", sans-serif;
    font-size: 11px;
    letter-spacing: 0.06em;
    color: #f6efe4;
    background: rgba(10, 9, 8, 0.82);
    border: 1px solid rgba(255, 226, 178, 0.22);
    backdrop-filter: blur(8px);
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.22s ease, transform 0.22s ease;
  }}
  .room-hotspot:hover .hotspot-tip {{
    opacity: 1;
    transform: translate(-50%, -100%) translateY(0);
  }}
  /* Left Architectural Desk Lamp Hotspot */
  .hs-lamp {{ left: 5%; top: 36%; width: 17%; height: 42%; }}
  body[data-scene="tokyo"] .hs-lamp {{ left: 6.5%; top: 22%; width: 18%; height: 55%; }}
  /* Right Baccarat Whisky Glass Hotspot */
  .hs-whisky {{ left: 68%; top: 61%; width: 10%; height: 24%; }}
  body[data-scene="tokyo"] .hs-whisky {{ left: 75.5%; top: 61%; width: 9%; height: 22%; }}
  /* Right Monte Carlo Clay Chips & Ivory Dice Hotspot */
  .hs-chips {{ left: 77.5%; top: 71%; width: 14%; height: 17%; }}
  body[data-scene="tokyo"] .hs-chips {{ left: 82%; top: 71%; width: 13%; height: 17%; }}

  /* ---------- CURATED BOOKS STAGE ON THE HAND-STITCHED ITALIAN SADDLE-LEATHER BLOTTER ---------- */
  .books-stage {{
    position: absolute;
    left: 22.6%;
    bottom: 15.3%;
    width: 44.2%;
    height: 32%;
    z-index: 15;
    display: flex;
    align-items: flex-end;
    justify-content: flex-start;
    gap: 2.3%;
    perspective: 1400px;
  }}

  .book-slot {{
    position: relative;
    cursor: pointer;
    transform-origin: bottom center;
    background: transparent;
    border: none;
    padding: 0;
    transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
    will-change: transform;
  }}
  .book-slot:focus-visible {{ outline: none; }}

  /* Book 01: Hero Unlocked Volume stepped slightly forward inside the warm desk lamp beam! */
  .book-slot.hero-book {{
    width: 24.0%;
    margin-bottom: -3.6%;
    margin-right: 2.5%;
    z-index: 6;
  }}
  .book-slot.hero-book .book-img {{ width: 100%; height: auto; }}

  /* Books 02-04: Three completely independent studio-photographed sealed editions curated on rear blotter plane */
  .book-slot.sealed-book {{
    height: 78.5%;
    width: auto;
    margin-bottom: 1.9%;
    z-index: 4;
  }}
  .book-slot.sealed-book .book-img {{ height: 100%; width: auto; }}

  /* Tactile Hover Lift + Perspective Pull-Out */
  .book-slot.hero-book:hover,
  .book-slot.hero-book:focus-visible {{
    transform: translate3d(0, -14px, 26px) rotateY(-4deg) scale(1.032);
    z-index: 12;
  }}
  .book-slot.sealed-book:hover,
  .book-slot.sealed-book:focus-visible {{
    transform: translate3d(0, -9px, 16px) rotateY(-2.5deg) scale(1.022);
    z-index: 10;
  }}
  .book-slot.is-recoil {{
    animation: waxRecoil 0.36s cubic-bezier(0.36, 0.07, 0.19, 0.97);
  }}
  @keyframes waxRecoil {{
    0%, 100% {{ transform: translate3d(0, -9px, 16px) rotate(0deg); }}
    22% {{ transform: translate3d(-4px, -9px, 16px) rotate(-1.4deg); }}
    48% {{ transform: translate3d(4px, -9px, 16px) rotate(1.2deg); }}
    74% {{ transform: translate3d(-2px, -9px, 16px) rotate(-0.6deg); }}
  }}

  /* Contact AO + Directional Cast Shadow + Satin Saddle-Leather Reflection */
  .book-ao {{
    position: absolute;
    left: 4%; right: 4%;
    height: 11px;
    border-radius: 50%;
    background: radial-gradient(ellipse at center, rgba(3, 2, 1, 0.94) 0%, rgba(3, 2, 1, 0.58) 55%, transparent 100%);
    filter: blur(3px);
    pointer-events: none;
    z-index: 1;
    transition: opacity 0.45s ease, transform 0.45s ease;
  }}
  .book-slot.sealed-book .book-ao {{ bottom: -3px; }}
  .book-slot.hero-book .book-ao {{ bottom: 7.4%; left: 2%; right: 6%; height: 13px; }}
  .book-slot:hover .book-ao {{ opacity: 0.55; transform: scale(0.92); }}

  .book-cast {{
    position: absolute;
    left: 10%; right: -34%;
    height: 26px;
    border-radius: 50%;
    background: radial-gradient(ellipse at 32% 50%, rgba(3, 2, 1, 0.78) 0%, rgba(3, 2, 1, 0.32) 58%, transparent 100%);
    filter: blur(9px);
    pointer-events: none;
    z-index: 0;
    transition: all 0.85s ease;
  }}
  .book-slot.sealed-book .book-cast {{ bottom: -10px; }}
  .book-slot.hero-book .book-cast {{ bottom: 4.5%; right: -38%; height: 30px; }}
  .book-slot:hover .book-cast {{ opacity: 0.48; transform: translateY(10px) scale(1.06); }}
  body[data-scene="tokyo"][data-light="off"] .book-cast {{
    left: -12%; right: -12%;
    background: radial-gradient(ellipse at 50% 50%, rgba(2, 4, 8, 0.76) 0%, rgba(2, 4, 8, 0.25) 62%, transparent 100%);
  }}

  .book-reflection {{
    position: absolute;
    left: 0; width: 100%; height: 100%;
    object-fit: contain;
    transform: scaleY(-0.42);
    transform-origin: top center;
    opacity: 0.16;
    filter: blur(2.6px) brightness(0.65) saturate(0.8);
    -webkit-mask-image: linear-gradient(to bottom, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0.18) 36%, transparent 68%);
    mask-image: linear-gradient(to bottom, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0.18) 36%, transparent 68%);
    pointer-events: none;
    z-index: 1;
    transition: opacity 0.45s ease, transform 0.45s ease;
  }}
  .book-slot.sealed-book .book-reflection {{ top: calc(100% - 4px); }}
  .book-slot.hero-book .book-reflection {{ top: calc(100% - 8.5%); opacity: 0.15; }}
  .book-slot:hover .book-reflection {{ opacity: 0.08; transform: scaleY(-0.34) translateY(-10px); }}

  .book-img {{
    position: relative;
    z-index: 3;
    display: block;
    pointer-events: none;
    transition: filter 0.85s ease;
  }}

  /* ZERO-ARTIFACT ALPHA-MASKED DYNAMIC LIGHTING & MOUSE-TRACKING GOLD FOIL SHEEN! */
  .book-foil-sheen {{
    position: absolute;
    inset: 0;
    z-index: 4;
    pointer-events: none;
    -webkit-mask-image: var(--book-mask);
    mask-image: var(--book-mask);
    -webkit-mask-size: 100% 100%;
    mask-size: 100% 100%;
    -webkit-mask-repeat: no-repeat;
    mask-repeat: no-repeat;
    background: linear-gradient(
      118deg,
      rgba(255, 220, 160, 0.14) 0%,
      transparent 28%,
      rgba(255, 240, 200, 0.0) calc(var(--sheen-x, 38%) - 14%),
      rgba(255, 232, 178, 0.24) var(--sheen-x, 38%),
      rgba(255, 240, 200, 0.0) calc(var(--sheen-x, 38%) + 14%),
      rgba(4, 2, 1, 0.22) 100%
    );
    mix-blend-mode: soft-light;
    opacity: 0.78;
    transition: opacity 0.6s ease;
  }}
  body[data-scene="tokyo"][data-light="off"] .book-foil-sheen {{
    background: linear-gradient(
      148deg,
      rgba(140, 192, 250, 0.22) 0%,
      transparent 32%,
      rgba(170, 212, 255, 0.0) calc(var(--sheen-x, 50%) - 15%),
      rgba(215, 235, 255, 0.22) var(--sheen-x, 50%),
      rgba(170, 212, 255, 0.0) calc(var(--sheen-x, 50%) + 15%),
      rgba(2, 4, 10, 0.36) 100%
    );
  }}

  /* ---------- 4-STATE PHYSICAL LIGHTING FILTERS ON BOOKS ---------- */
  body[data-scene="ginza"][data-light="on"] .book-img {{
    filter: brightness(0.92) contrast(1.04) sepia(0.08) drop-shadow(10px 8px 14px rgba(4, 2, 1, 0.62));
  }}
  body[data-scene="ginza"][data-light="on"] .hero-book .book-img {{
    filter: brightness(0.96) contrast(1.05) sepia(0.05) drop-shadow(12px 10px 16px rgba(4, 2, 1, 0.68));
  }}
  body[data-scene="ginza"][data-light="off"] .book-img {{
    filter: brightness(0.76) contrast(1.12) sepia(0.14) drop-shadow(14px 10px 18px rgba(2, 1, 0, 0.82));
  }}
  body[data-scene="ginza"][data-light="off"] .hero-book .book-img {{
    filter: brightness(0.92) contrast(1.10) sepia(0.10) drop-shadow(16px 12px 20px rgba(2, 1, 0, 0.85));
  }}
  body[data-scene="ginza"][data-light="off"] .sealed-book:nth-child(3) .book-img {{
    filter: brightness(0.70) contrast(1.14) sepia(0.15) drop-shadow(14px 10px 18px rgba(2, 1, 0, 0.85));
  }}
  body[data-scene="ginza"][data-light="off"] .sealed-book:nth-child(4) .book-img {{
    filter: brightness(0.64) contrast(1.16) sepia(0.16) drop-shadow(14px 10px 18px rgba(2, 1, 0, 0.88));
  }}
  body[data-scene="tokyo"][data-light="on"] .book-img {{
    filter: brightness(0.88) contrast(1.06) saturate(0.94) drop-shadow(0 -2px 10px rgba(130, 180, 235, 0.22)) drop-shadow(10px 10px 16px rgba(2, 4, 8, 0.72));
  }}
  body[data-scene="tokyo"][data-light="on"] .hero-book .book-img {{
    filter: brightness(0.95) contrast(1.06) drop-shadow(-2px -2px 10px rgba(255, 212, 148, 0.24)) drop-shadow(12px 12px 18px rgba(2, 4, 8, 0.76));
  }}
  body[data-scene="tokyo"][data-light="off"] .book-img {{
    filter: brightness(0.68) contrast(1.12) saturate(0.86) hue-rotate(-4deg) drop-shadow(0 -3px 14px rgba(115, 175, 245, 0.34)) drop-shadow(6px 10px 18px rgba(2, 5, 12, 0.86));
  }}
  body[data-scene="tokyo"][data-light="off"] .hero-book .book-img {{
    filter: brightness(0.74) contrast(1.12) saturate(0.90) drop-shadow(0 -3px 14px rgba(120, 182, 248, 0.34)) drop-shadow(6px 10px 18px rgba(2, 5, 12, 0.86));
  }}
  body[data-scene="tokyo"][data-light="off"] .sealed-book:nth-child(4) .book-img {{
    filter: brightness(0.72) contrast(1.12) saturate(0.92) drop-shadow(4px -2px 14px rgba(255, 138, 60, 0.34)) drop-shadow(0 -3px 12px rgba(115, 175, 245, 0.24));
  }}

  /* ---------- CINEMA OVERLAY UI (Fixed to Viewport — Always Crisp & Readable!) ---------- */
  .cinema-vignette {{
    position: fixed;
    inset: 0;
    pointer-events: none;
    z-index: 20;
    background:
      linear-gradient(180deg, rgba(5,4,3,0.72) 0%, rgba(5,4,3,0.16) 11%, transparent 25%, transparent 86%, rgba(4,3,2,0.86) 100%),
      radial-gradient(ellipse 92% 88% at 50% 50%, transparent 58%, rgba(4,3,2,0.44) 100%);
  }}

  .topbar {{
    position: fixed;
    top: 0; left: 0; right: 0;
    height: 58px;
    padding: 0 38px;
    z-index: 40;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    font-family: "Inter", "PingFang SC", "Microsoft YaHei UI", sans-serif;
    font-size: 11.5px;
    letter-spacing: 0.13em;
    color: rgba(244, 237, 226, 0.74);
  }}
  .brand {{
    display: flex; align-items: center; gap: 10px;
    text-decoration: none; color: inherit;
    white-space: nowrap;
  }}
  .brand strong {{ color: #f8f2e8; font-weight: 600; letter-spacing: 0.18em; }}
  .brand-sep {{ opacity: 0.35; }}

  .controls-center {{
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: nowrap;
  }}
  .pill-group {{
    display: inline-flex;
    align-items: center;
    gap: 2px;
    padding: 3px;
    border-radius: 999px;
    background: rgba(10, 9, 8, 0.64);
    border: 1px solid rgba(255, 234, 198, 0.16);
    backdrop-filter: blur(14px);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.42);
  }}
  .ctrl-btn {{
    padding: 5px 12px;
    border-radius: 999px;
    font-family: inherit;
    font-size: 11.2px;
    letter-spacing: 0.05em;
    color: rgba(244, 237, 226, 0.64);
    border: none;
    background: transparent;
    cursor: pointer;
    white-space: nowrap;
    transition: all 0.28s ease;
  }}
  .ctrl-btn:hover {{ color: #fff8ed; }}
  .ctrl-btn.active {{
    background: rgba(218, 174, 102, 0.25);
    color: #fae9c8;
    box-shadow: inset 0 0 0 1px rgba(226, 186, 118, 0.44);
  }}
  body[data-scene="tokyo"] .ctrl-btn.active {{
    background: rgba(124, 168, 214, 0.25);
    color: #e6f2ff;
    box-shadow: inset 0 0 0 1px rgba(154, 196, 238, 0.42);
  }}

  .topbar-right {{
    display: flex;
    align-items: center;
    gap: 18px;
    white-space: nowrap;
  }}
  .stat-pill {{
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 11.2px;
    letter-spacing: 0.04em;
    color: rgba(244, 237, 226, 0.68);
  }}
  .stat-dot {{
    display: inline-block; width: 6px; height: 6px; border-radius: 50%;
    background: #52c987;
    box-shadow: 0 0 8px rgba(82, 201, 135, 0.8);
  }}
  .x-link {{
    color: rgba(244, 237, 226, 0.78);
    text-decoration: none;
    transition: color 0.2s ease;
  }}
  .x-link:hover {{ color: #f4cc82; }}

  /* Exhibition Header Inside Stage-World (So it stays aligned with the center Venetian wall / Tokyo window bay!) */
  .editorial-head {{
    position: absolute;
    z-index: 25;
    pointer-events: none;
    transition: all 0.85s cubic-bezier(0.22, 1, 0.36, 1);
  }}
  body[data-scene="ginza"] .editorial-head {{
    top: 14.3%;
    left: 50%;
    transform: translateX(-50%);
    text-align: center;
    width: 34%;
  }}
  body[data-scene="tokyo"] .editorial-head {{
    top: 12.0%;
    left: 31.0%;
    transform: translateX(0);
    text-align: left;
    width: 30%;
  }}
  .kicker {{
    font-family: ui-monospace, Menlo, monospace;
    font-size: clamp(9px, 0.72vw, 11px);
    font-weight: 600;
    letter-spacing: 0.28em;
    color: #d6a960;
    margin-bottom: 10px;
    text-shadow: 0 2px 12px rgba(0, 0, 0, 0.85);
  }}
  body[data-scene="tokyo"] .kicker {{ color: #bdd4ec; }}
  .editorial-head h1 {{
    font-size: clamp(24px, 2.25vw, 38px);
    font-weight: 700;
    line-height: 1.28;
    letter-spacing: 0.05em;
    color: #f6f0e6;
    text-shadow: 0 6px 30px rgba(0, 0, 0, 0.8);
    margin-bottom: 8px;
  }}
  .editorial-head h1 .sub-title {{
    display: block;
    font-size: clamp(14px, 1.18vw, 20px);
    font-weight: 600;
    letter-spacing: 0.24em;
    color: rgba(244, 234, 218, 0.88);
    margin-top: 3px;
  }}
  .editorial-head p {{
    font-family: "PingFang SC", "Microsoft YaHei UI", sans-serif;
    font-size: clamp(11px, 0.84vw, 13px);
    line-height: 1.65;
    color: rgba(244, 237, 226, 0.64);
    letter-spacing: 0.04em;
    text-shadow: 0 2px 14px rgba(0, 0, 0, 0.9);
  }}

  /* Bottom Bar Fixed to Viewport */
  .bottom-bar {{
    position: fixed;
    left: 38px; right: 38px; bottom: 20px;
    z-index: 40;
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 18px;
    pointer-events: none;
  }}
  .book-caption {{
    display: flex;
    align-items: baseline;
    gap: 15px;
    flex-wrap: wrap;
    transition: opacity 0.25s ease;
  }}
  .cap-no {{
    font-family: ui-monospace, Menlo, monospace;
    font-size: 11px; letter-spacing: 0.22em; color: #d8ac62;
  }}
  body[data-scene="tokyo"] .cap-no {{ color: #bcd5ee; }}
  .cap-title {{ font-size: 16.5px; font-weight: 700; letter-spacing: 0.02em; color: #f6efe4; }}
  .cap-meta {{
    font-family: "PingFang SC", "Microsoft YaHei UI", sans-serif;
    font-size: 12px; color: rgba(244, 237, 226, 0.60);
  }}
  .hint-pill {{
    font-family: "PingFang SC", "Microsoft YaHei UI", sans-serif;
    font-size: 11.2px; letter-spacing: 0.05em; color: rgba(244, 237, 226, 0.70);
    padding: 6px 14px; border-radius: 999px;
    border: 1px solid rgba(255, 232, 196, 0.14);
    background: rgba(8, 7, 6, 0.62);
    backdrop-filter: blur(10px);
    white-space: nowrap;
  }}

  /* Whisper-quiet Toast for Sealed Books / Chips / Whisky */
  .study-toast {{
    position: fixed;
    left: 50%;
    bottom: 72px;
    transform: translate(-50%, 10px);
    z-index: 60;
    padding: 10px 20px;
    border-radius: 999px;
    font-family: "Inter", "PingFang SC", sans-serif;
    font-size: 12.5px;
    letter-spacing: 0.03em;
    color: #f6efe4;
    background: rgba(12, 10, 9, 0.88);
    border: 1px solid rgba(228, 186, 118, 0.28);
    backdrop-filter: blur(16px);
    box-shadow: 0 14px 36px rgba(0, 0, 0, 0.55);
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.28s ease, transform 0.28s ease;
    max-width: min(90vw, 560px);
    text-align: center;
  }}
  .study-toast.is-show {{
    opacity: 1;
    transform: translate(-50%, 0);
  }}
  .study-toast a {{
    color: #eab96c;
    text-decoration: underline;
    pointer-events: auto;
  }}

  /* ---------- HOLLYWOOD 3D PHYSICAL BOOK-OPENING CHOREOGRAPHY OVERLAY ---------- */
  .book-open-theater {{
    position: fixed;
    inset: 0;
    z-index: 999;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(6, 5, 4, 0);
    backdrop-filter: blur(0px);
    pointer-events: none;
    opacity: 0;
    perspective: 1800px;
    transition: background 0.45s ease, backdrop-filter 0.45s ease, opacity 0.2s ease;
  }}
  .book-open-theater.is-active {{
    pointer-events: auto;
    opacity: 1;
    background: rgba(6, 5, 4, 0.82);
    backdrop-filter: blur(14px);
  }}
  .open-book-rig {{
    position: relative;
    width: min(300px, 68vw);
    aspect-ratio: 384 / 620;
    transform-style: preserve-3d;
    transform: scale(0.76) translateY(24px);
    transition: transform 0.48s cubic-bezier(0.22, 1, 0.36, 1);
  }}
  .book-open-theater.is-active .open-book-rig {{
    transform: scale(1.06) translateY(0);
  }}
  .open-book-flyleaf {{
    position: absolute;
    inset: 3% 4% 11% 6%;
    border-radius: 3px 10px 10px 3px;
    background: radial-gradient(circle at 30% 25%, #fcf9f2 0%, #f3ecdf 65%, #e8decb 100%);
    color: #2b241c;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 26px;
    box-shadow: inset 18px 0 28px rgba(45, 32, 16, 0.16), 0 24px 60px rgba(0, 0, 0, 0.65);
    transform: translateZ(-2px);
    transition: transform 0.42s cubic-bezier(0.22, 1, 0.36, 1);
  }}
  .flyleaf-no {{
    font-family: ui-monospace, Menlo, monospace;
    font-size: 10px; letter-spacing: 0.26em; color: #9a7438; margin-bottom: 12px;
  }}
  .flyleaf-title {{
    font-size: 24px; font-weight: 700; letter-spacing: 0.08em; margin-bottom: 8px;
  }}
  .flyleaf-sub {{
    font-size: 12px; color: #70604d; letter-spacing: 0.08em;
  }}
  .open-book-cover-leaf {{
    position: absolute;
    inset: 0;
    transform-origin: 8% 50%;
    transform-style: preserve-3d;
    transition: transform 0.64s cubic-bezier(0.32, 0.04, 0.18, 1), opacity 0.45s ease;
    will-change: transform;
  }}
  .open-book-cover-leaf img {{
    width: 100%; height: 100%; object-fit: contain; display: block;
    filter: drop-shadow(0 24px 48px rgba(0, 0, 0, 0.72));
  }}
  .book-open-theater.is-swing .open-book-cover-leaf {{
    transform: rotateY(-136deg);
    opacity: 0.15;
  }}
  .book-open-theater.is-enter .open-book-flyleaf {{
    transform: scale(5.6);
  }}
  .page-veil {{
    position: fixed;
    inset: 0;
    z-index: 1000;
    background: #f6f1e7;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.28s ease;
  }}
  body[data-paper-veil="dark"] .page-veil {{ background: #141210; }}
  .page-veil.is-show {{ opacity: 1; }}

  /* ---------- DEDICATED LUXURY MOBILE LAYOUT (≤ 820px — iPhone / X Visitors!) ---------- */
  .mobile-shelf {{ display: none; }}
  @media (max-width: 820px) {{
    html, body {{ overflow-y: auto; overflow-x: hidden; height: auto; min-height: 100%; }}
    .viewport {{
      position: fixed;
      inset: 0;
      height: 100%;
    }}
    .stage-world {{
      width: 100%;
      height: 100%;
      transform: translate(-50%, -50%);
    }}
    .scene-bg {{ object-position: 64% center; }}
    .books-stage, .editorial-head, .room-hotspot, .bottom-bar, .caustic-pulse {{ display: none !important; }}
    canvas#rainCanvas {{ height: 100%; }}

    .topbar {{
      position: fixed;
      padding: 8px 12px;
      height: auto;
      flex-wrap: wrap;
      gap: 6px;
      background: linear-gradient(180deg, rgba(6,5,4,0.88) 0%, rgba(6,5,4,0.42) 78%, transparent 100%);
    }}
    .brand {{ font-size: 10px; gap: 6px; }}
    .topbar-right {{ font-size: 10px; gap: 8px; }}
    .controls-center {{
      order: 3;
      width: 100%;
      justify-content: center;
      flex-wrap: wrap;
      gap: 5px;
    }}
    .pill-group {{ padding: 2px; }}
    .ctrl-btn {{ padding: 4px 8px; font-size: 10.2px; letter-spacing: 0.02em; }}

    .mobile-shelf {{
      display: flex;
      flex-direction: column;
      position: relative;
      z-index: 32;
      min-height: 780px;
      padding: 112px 16px 28px;
      justify-content: space-between;
    }}
    .mob-head {{
      text-align: center;
      margin-bottom: 14px;
    }}
    .mob-head .kicker {{ font-size: 9.5px; margin-bottom: 6px; }}
    .mob-head h1 {{
      font-size: 25px; font-weight: 700; line-height: 1.28;
      color: #f6f0e6; text-shadow: 0 4px 20px rgba(0, 0, 0, 0.85);
      margin-bottom: 6px;
    }}
    .mob-head h1 .mob-sub {{
      display: block;
      font-size: 15px;
      font-weight: 600;
      letter-spacing: 0.2em;
      color: rgba(244, 234, 218, 0.86);
      margin-top: 2px;
    }}
    .mob-head p {{
      font-family: "PingFang SC", sans-serif;
      font-size: 12px; color: rgba(244, 237, 226, 0.72);
      text-shadow: 0 2px 10px rgba(0, 0, 0, 0.9);
    }}

    .mob-carousel {{
      display: flex;
      gap: 16px;
      overflow-x: auto;
      scroll-snap-type: x mandatory;
      padding: 12px 14vw 24px;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: none;
    }}
    .mob-carousel::-webkit-scrollbar {{ display: none; }}
    .mob-book-card {{
      flex: 0 0 68vw;
      max-width: 250px;
      scroll-snap-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      background: rgba(10, 9, 8, 0.56);
      border: 1px solid rgba(255, 228, 185, 0.16);
      border-radius: 18px;
      padding: 18px 16px 16px;
      backdrop-filter: blur(14px);
      text-align: center;
      box-shadow: 0 18px 42px rgba(0, 0, 0, 0.56);
    }}
    .mob-book-card img {{
      height: 224px;
      width: auto;
      max-width: 100%;
      object-fit: contain;
      filter: drop-shadow(0 16px 26px rgba(0, 0, 0, 0.72));
      margin-bottom: 14px;
    }}
    .mob-book-no {{
      font-family: ui-monospace, monospace;
      font-size: 10px; letter-spacing: 0.22em; color: #d8ac62; margin-bottom: 4px;
    }}
    .mob-book-title {{
      font-size: 15.5px; font-weight: 700; color: #f6efe4; margin-bottom: 6px; line-height: 1.35;
    }}
    .mob-book-sub {{
      font-family: "PingFang SC", sans-serif;
      font-size: 11.5px; color: rgba(244, 237, 226, 0.62); margin-bottom: 14px; line-height: 1.5;
    }}
    .mob-cta {{
      display: inline-flex; align-items: center; justify-content: center;
      padding: 9px 20px; border-radius: 999px;
      font-family: "Inter", "PingFang SC", sans-serif;
      font-size: 12.5px; font-weight: 600;
      border: none; cursor: pointer; text-decoration: none;
    }}
    .mob-cta.primary {{
      background: linear-gradient(135deg, #d8ab61, #b98334);
      color: #16110a;
      box-shadow: 0 8px 22px rgba(216, 171, 97, 0.34);
    }}
    .mob-cta.sealed {{
      background: rgba(255, 255, 255, 0.08);
      color: rgba(244, 237, 226, 0.72);
      border: 1px solid rgba(255, 228, 185, 0.18);
    }}
    .mob-foot {{
      text-align: center;
      font-family: "Inter", "PingFang SC", sans-serif;
      font-size: 11px; color: rgba(244, 237, 226, 0.56);
    }}
  }}
</style>
</head>
<body data-scene="tokyo" data-light="on" data-stats-api="{api_esc}">

<div class="viewport">
  <div class="stage-world" id="stageWorld">
    <!-- 4 Pixel-Locked Architectural Lighting Plates -->
    <img class="scene-bg bg-ginza-warm" src="./assets/study/bg_ginza_warm.jpg" alt="" loading="eager">
    <img class="scene-bg bg-ginza-dim"  src="./assets/study/bg_ginza_dim.jpg"  alt="" loading="eager">
    <img class="scene-bg bg-tokyo-warm" id="tokyoBgImg" src="./assets/study/bg_tokyo_warm.jpg" alt="" loading="eager">
    <img class="scene-bg bg-tokyo-neon" src="./assets/study/bg_tokyo_neon.jpg" alt="" loading="eager">

    <!-- Real-time Atmospheric Optical Layers -->
    <div class="storm-flash" id="stormFlash" aria-hidden="true"></div>
    <div class="tower-beacon" aria-hidden="true"></div>
    <canvas id="rainCanvas" width="1440" height="495" aria-hidden="true"></canvas>
    <canvas id="dustCanvas" width="1440" height="810" aria-hidden="true"></canvas>
    <div class="caustic-pulse" id="causticPulse" aria-hidden="true"></div>

    <!-- Exhibition Title Framed Inside Center Wall / Window Bay -->
    <header class="editorial-head">
      <div class="kicker">PRIVATE ARCHIVE · SERIES 01</div>
      <h1>失控的大脑<span class="sub-title">全球超级赌徒档案</span></h1>
      <p>四桩真实崩塌档案 · 心理学、神经科学与博弈论深度精读</p>
    </header>

    <!-- 4 Independent Studio-Photographed Hardcover Books on the Saddle-Leather Desk Blotter -->
    <main class="books-stage" aria-label="书房藏书">
      <button type="button" class="book-slot hero-book" data-idx="0" style="--book-mask: url('./assets/study/book01_tokeru_real.png');" aria-label="翻开阅读《熔ける：百亿日元是如何融化在牌桌上的》">
        <span class="book-cast" aria-hidden="true"></span>
        <span class="book-ao" aria-hidden="true"></span>
        <img class="book-reflection" src="./assets/study/book01_tokeru_real.png" alt="" aria-hidden="true">
        <img class="book-img" src="./assets/study/book01_tokeru_real.png" alt="熔ける：百亿深渊">
        <span class="book-foil-sheen" aria-hidden="true"></span>
      </button>

      <button type="button" class="book-slot sealed-book" data-idx="1" style="--book-mask: url('./assets/study/book02_navy_real.png');" aria-label="未启封档案 02">
        <span class="book-cast" aria-hidden="true"></span>
        <span class="book-ao" aria-hidden="true"></span>
        <img class="book-reflection" src="./assets/study/book02_navy_real.png" alt="" aria-hidden="true">
        <img class="book-img" src="./assets/study/book02_navy_real.png" alt="未启封档案 02">
        <span class="book-foil-sheen" aria-hidden="true"></span>
      </button>

      <button type="button" class="book-slot sealed-book" data-idx="2" style="--book-mask: url('./assets/study/book03_emerald_real.png');" aria-label="未启封档案 03">
        <span class="book-cast" aria-hidden="true"></span>
        <span class="book-ao" aria-hidden="true"></span>
        <img class="book-reflection" src="./assets/study/book03_emerald_real.png" alt="" aria-hidden="true">
        <img class="book-img" src="./assets/study/book03_emerald_real.png" alt="未启封档案 03">
        <span class="book-foil-sheen" aria-hidden="true"></span>
      </button>

      <button type="button" class="book-slot sealed-book" data-idx="3" style="--book-mask: url('./assets/study/book04_oxblood_real.png');" aria-label="未启封档案 04">
        <span class="book-cast" aria-hidden="true"></span>
        <span class="book-ao" aria-hidden="true"></span>
        <img class="book-reflection" src="./assets/study/book04_oxblood_real.png" alt="" aria-hidden="true">
        <img class="book-img" src="./assets/study/book04_oxblood_real.png" alt="未启封档案 04">
        <span class="book-foil-sheen" aria-hidden="true"></span>
      </button>
    </main>

    <!-- Invisible Tactile Hotspots Over Real Photographed Lamp, Whisky Glass & Casino Chips -->
    <button type="button" class="room-hotspot hs-lamp" id="hsLamp" aria-label="切换桌面台灯光影">
      <span class="hotspot-tip">💡 点击台灯切换光影</span>
    </button>
    <button type="button" class="room-hotspot hs-whisky" id="hsWhisky" aria-label="轻触巴卡拉威士忌杯">
      <span class="hotspot-tip">🥃 轻碰冰块</span>
    </button>
    <button type="button" class="room-hotspot hs-chips" id="hsChips" aria-label="轻拨筹码与象牙骰">
      <span class="hotspot-tip">🎲 拨动筹码 · 抽一句牌桌心理学</span>
    </button>
  </div>
</div>

<div class="cinema-vignette" aria-hidden="true"></div>

<!-- Top Controls -->
<nav class="topbar" aria-label="书房控制台">
  <a class="brand" href="index.html">
    <strong>PRIVATE ARCHIVE</strong>
    <span class="brand-sep">/</span>
    <span>{author_esc} {handle_esc}</span>
  </a>

  <div class="controls-center">
    <div class="pill-group" role="group" aria-label="切换书房空间">
      <button type="button" class="ctrl-btn" data-set-scene="ginza">🕯️ 银座</button>
      <button type="button" class="ctrl-btn active" data-set-scene="tokyo">🌧️ 东京雨夜</button>
    </div>
    <div class="pill-group" role="group" aria-label="切换书房光影">
      <button type="button" class="ctrl-btn active" data-set-light="on">💡 暖灯</button>
      <button type="button" class="ctrl-btn" data-set-light="off">🌙 微光</button>
    </div>
    <div class="pill-group">
      <button type="button" class="ctrl-btn" id="audioToggle" title="开启或静音冬夜雨声与实体交互音效">🔇</button>
    </div>
  </div>

  <div class="topbar-right">
    <span class="stat-pill" id="studyStatPill"><i class="stat-dot" aria-hidden="true"></i><span id="studyStatText">书房在读</span></span>
    <a class="x-link" href="{x_url_esc}" target="_blank" rel="noopener noreferrer">𝕏 {handle_esc}</a>
  </div>
</nav>

<!-- Desktop Bottom Museum Plaque -->
<footer class="bottom-bar">
  <div class="book-caption" id="bookCaption">
    <span class="cap-no" id="capNo">PLATE 01</span>
    <span class="cap-title" id="capTitle">熔ける：百亿日元是如何融化在牌桌上的</span>
    <span class="cap-meta" id="capMeta">{episode_count or 24} 集 · {chars_wan} 万字 · {sandbox_count or 12} 互动实验 · 点击翻开阅读</span>
  </div>
  <div class="hint-pill">点击台灯切换光影 · 悬停抽书 · 点击《百亿深渊》立体翻页入书</div>
</footer>

<!-- Dedicated Mobile Vertical Sanctuary Experience -->
<section class="mobile-shelf" aria-label="移动版私人书房">
  <div class="mob-head">
    <div class="kicker">PRIVATE ARCHIVE · SERIES 01</div>
    <h1>失控的大脑<span class="mob-sub">全球超级赌徒档案</span></h1>
    <p>左右滑动挑选藏书 · 顶部切换双书房与光影</p>
  </div>

  <div class="mob-carousel">
    <article class="mob-book-card">
      <img src="./assets/study/book01_tokeru_real.png" alt="熔ける：百亿深渊">
      <div class="mob-book-no">PLATE 01 · 已启封</div>
      <div class="mob-book-title">熔ける：百亿日元是如何融化在牌桌上的</div>
      <div class="mob-book-sub">{episode_count or 24} 集 · {chars_wan} 万字 · {sandbox_count or 12} 个交互实验</div>
      <button type="button" class="mob-cta primary" data-open-hero>翻开阅读 →</button>
    </article>

    <article class="mob-book-card">
      <img src="./assets/study/book02_navy_real.png" alt="未启封档案 02">
      <div class="mob-book-no">ARCHIVE NO. 02</div>
      <div class="mob-book-title">未启封档案 · 02</div>
      <div class="mob-book-sub">午夜蓝比利时亚麻火漆精装 · 即将启封</div>
      <a class="mob-cta sealed" href="{x_url_esc}" target="_blank" rel="noopener noreferrer">关注 {handle_esc} 追更</a>
    </article>

    <article class="mob-book-card">
      <img src="./assets/study/book03_emerald_real.png" alt="未启封档案 03">
      <div class="mob-book-no">ARCHIVE NO. 03</div>
      <div class="mob-book-title">未启封档案 · 03</div>
      <div class="mob-book-sub">英伦墨绿亚麻 · 罗盘火漆精装 · 筹备中</div>
      <a class="mob-cta sealed" href="{x_url_esc}" target="_blank" rel="noopener noreferrer">关注 {handle_esc} 追更</a>
    </article>

    <article class="mob-book-card">
      <img src="./assets/study/book04_oxblood_real.png" alt="未启封档案 04">
      <div class="mob-book-no">ARCHIVE NO. 04</div>
      <div class="mob-book-title">未启封档案 · 04</div>
      <div class="mob-book-sub">酒褐小牛皮 · 双环丝绳火漆 · 筹备中</div>
      <a class="mob-cta sealed" href="{x_url_esc}" target="_blank" rel="noopener noreferrer">关注 {handle_esc} 追更</a>
    </article>
  </div>

  <div class="mob-foot">{author_esc} {handle_esc} · 顶部可开启冬夜窗外雨声</div>
</section>

<!-- Whisper Toast -->
<div class="study-toast" id="studyToast" role="status" aria-live="polite"></div>

<!-- 3D Physical Book-Opening Choreography Theater -->
<div class="book-open-theater" id="bookOpenTheater" aria-hidden="true">
  <div class="open-book-rig">
    <div class="open-book-flyleaf">
      <div class="flyleaf-no">PLATE 01 · PRIVATE ARCHIVE</div>
      <div class="flyleaf-title">熔ける</div>
      <div class="flyleaf-sub">百亿日元是如何融化在牌桌上的</div>
    </div>
    <div class="open-book-cover-leaf">
      <img src="./assets/study/book01_tokeru_real.png" alt="">
    </div>
  </div>
</div>
<div class="page-veil" id="pageVeil" aria-hidden="true"></div>

<script>
(function () {{
  "use strict";

  var BOOKS_META = {meta_json};
  var X_URL = {json.dumps(author_x_url)};
  var X_HANDLE = {json.dumps(author_x_handle)};
  var QUOTES = [
    "庄家在百家乐上的数学优势只有 1.06%，真正吞掉百亿的不是赔率，是输红眼后被锁死的参照点。",
    "在新加坡金沙连打 48 小时不眠不休时，负责风险预警的脑岛几乎停止工作，大脑只剩下多巴胺的回本执念。",
    "2009 年秋天他原本已经把前面亏的钱全部赢回来了，但真正让人上瘾的从不是赢钱，而是赢钱前一秒的不确定性。",
    "筹码把真金白银替换成塑料圆片，本质是在物理层面切断大脑的支付痛感。",
    "大王制纸三代目在自传终章只留下一句结论：这世上最不可信的，就是以为自己能随时收手的自己。",
    "每一次侥幸蒙赢，都是喂给大脑的一剂毒药——它把运气错当成手艺，把止损线推向悬崖。"
  ];
  var quoteIdx = 0;

  var body = document.body;
  var stageWorld = document.getElementById("stageWorld");
  var capNo = document.getElementById("capNo");
  var capTitle = document.getElementById("capTitle");
  var capMeta = document.getElementById("capMeta");
  var toastEl = document.getElementById("studyToast");
  var toastTimer = null;

  // Keep .stage-world mathematically aspect-locked to 16:9 on every desktop monitor (zero iOS vh jump!)
  function resizeStageWorld() {{
    if (!stageWorld) return;
    var vw = window.innerWidth || 1440;
    var vh = window.innerHeight || 810;
    if (vw <= 820) {{
      stageWorld.style.width = vw + "px";
      stageWorld.style.height = Math.max(vh, 760) + "px";
    }} else {{
      var targetW = Math.max(vw, vh * (16 / 9));
      var targetH = targetW * (9 / 16);
      stageWorld.style.width = Math.ceil(targetW) + "px";
      stageWorld.style.height = Math.ceil(targetH) + "px";
    }}
  }}
  resizeStageWorld();
  window.addEventListener("resize", resizeStageWorld, {{ passive: true }});

  // Match paper veil to user's saved reader theme so book-open transition has ZERO flash!
  try {{
    var savedTheme = localStorage.getItem("mag-theme");
    if (savedTheme === "dark" || savedTheme === "oled") body.setAttribute("data-paper-veil", "dark");
    var savedScene = localStorage.getItem("dr-study-scene");
    var savedLight = localStorage.getItem("dr-study-light");
    if (savedScene === "ginza" || savedScene === "tokyo") body.setAttribute("data-scene", savedScene);
    if (savedLight === "on" || savedLight === "off") body.setAttribute("data-light", savedLight);
  }} catch (e) {{}}

  function syncButtons() {{
    var sc = body.getAttribute("data-scene");
    var lt = body.getAttribute("data-light");
    document.querySelectorAll("[data-set-scene]").forEach(function (b) {{
      b.classList.toggle("active", b.getAttribute("data-set-scene") === sc);
    }});
    document.querySelectorAll("[data-set-light]").forEach(function (b) {{
      b.classList.toggle("active", b.getAttribute("data-set-light") === lt);
    }});
  }}
  syncButtons();

  function showToast(htmlMsg, ms) {{
    if (!toastEl) return;
    toastEl.innerHTML = htmlMsg;
    toastEl.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {{
      toastEl.classList.remove("is-show");
    }}, ms || 3400);
  }}

  // ---------- PURE WEB AUDIO FOLEY ENGINE (Zero MP3 needed: Winter Rain + Lamp Click + Crystal Clink + Clay Clack + Page Turn!) ----------
  var audioCtx = null;
  var audioEnabled = false;
  var rainGain = null;
  var rainNode = null;

  function ensureAudio() {{
    if (!audioCtx) {{
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }}
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  }}

  function updateRainAudio() {{
    if (!audioEnabled) {{
      if (rainGain && audioCtx) rainGain.gain.setTargetAtTime(0.0, audioCtx.currentTime, 0.25);
      return;
    }}
    var ctx = ensureAudio();
    if (!ctx) return;
    if (!rainNode) {{
      var bufLen = ctx.sampleRate * 3;
      var buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
      var data = buf.getChannelData(0);
      var lastOut = 0;
      for (var i = 0; i < bufLen; i++) {{
        var white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.032 * white) / 1.032;
        lastOut = data[i];
        data[i] *= 2.8;
      }}
      var src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      var lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 1150;

      var hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 180;

      rainGain = ctx.createGain();
      rainGain.gain.value = 0;

      src.connect(lp);
      lp.connect(hp);
      hp.connect(rainGain);
      rainGain.connect(ctx.destination);
      src.start();
      rainNode = src;
    }}
    var isTokyo = body.getAttribute("data-scene") === "tokyo";
    rainGain.gain.setTargetAtTime(isTokyo ? 0.085 : 0.012, ctx.currentTime, 0.45);
  }}

  function playFoley(kind) {{
    if (!audioEnabled) return;
    var ctx = ensureAudio();
    if (!ctx) return;
    var now = ctx.currentTime;
    if (kind === "lamp") {{
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(1600, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.032);
      g.gain.setValueAtTime(0.16, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(now); osc.stop(now + 0.04);
    }} else if (kind === "whisky") {{
      [2180, 3290].forEach(function (freq, idx) {{
        var o = ctx.createOscillator();
        var g = ctx.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(freq, now + idx * 0.045);
        g.gain.setValueAtTime(0.07, now + idx * 0.045);
        g.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.045 + 0.42);
        o.connect(g); g.connect(ctx.destination);
        o.start(now + idx * 0.045); o.stop(now + idx * 0.045 + 0.45);
      }});
    }} else if (kind === "chip") {{
      [0, 0.055, 0.105].forEach(function (dt, i) {{
        var o = ctx.createOscillator();
        var g = ctx.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(1850 + i * 240, now + dt);
        o.frequency.exponentialRampToValueAtTime(680, now + dt + 0.035);
        g.gain.setValueAtTime(0.09, now + dt);
        g.gain.exponentialRampToValueAtTime(0.001, now + dt + 0.04);
        o.connect(g); g.connect(ctx.destination);
        o.start(now + dt); o.stop(now + dt + 0.045);
      }});
    }} else if (kind === "page") {{
      var bl = Math.floor(ctx.sampleRate * 0.24);
      var b = ctx.createBuffer(1, bl, ctx.sampleRate);
      var d = b.getChannelData(0);
      for (var i = 0; i < bl; i++) {{
        var env = Math.sin((i / bl) * Math.PI);
        d[i] = (Math.random() * 2 - 1) * env * 0.25;
      }}
      var s = ctx.createBufferSource(); s.buffer = b;
      var f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 1400; f.Q.value = 1.2;
      var g = ctx.createGain(); g.gain.value = 0.28;
      s.connect(f); f.connect(g); g.connect(ctx.destination);
      s.start(now);
    }} else if (kind === "seal") {{
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(160, now);
      o.frequency.exponentialRampToValueAtTime(62, now + 0.08);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      o.connect(g); g.connect(ctx.destination);
      o.start(now); o.stop(now + 0.1);
    }}
  }}

  var audioBtn = document.getElementById("audioToggle");
  if (audioBtn) {{
    audioBtn.addEventListener("click", function () {{
      audioEnabled = !audioEnabled;
      audioBtn.textContent = audioEnabled ? "🔊" : "🔇";
      audioBtn.classList.toggle("active", audioEnabled);
      if (audioEnabled) {{
        ensureAudio();
        playFoley("lamp");
      }}
      updateRainAudio();
    }});
  }}

  // ---------- SCENE & LIGHTING SWITCHES ----------
  function setScene(sc) {{
    body.setAttribute("data-scene", sc);
    try {{ localStorage.setItem("dr-study-scene", sc); }} catch (e) {{}}
    syncButtons();
    updateRainAudio();
  }}
  function setLight(lt) {{
    body.setAttribute("data-light", lt);
    try {{ localStorage.setItem("dr-study-light", lt); }} catch (e) {{}}
    syncButtons();
    playFoley("lamp");
  }}

  document.querySelectorAll("[data-set-scene]").forEach(function (btn) {{
    btn.addEventListener("click", function () {{ setScene(btn.getAttribute("data-set-scene")); }});
  }});
  document.querySelectorAll("[data-set-light]").forEach(function (btn) {{
    btn.addEventListener("click", function () {{ setLight(btn.getAttribute("data-set-light")); }});
  }});

  // Clickable Physical Desk Lamp Hotspot
  var hsLamp = document.getElementById("hsLamp");
  if (hsLamp) {{
    hsLamp.addEventListener("click", function () {{
      var cur = body.getAttribute("data-light");
      var nxt = cur === "on" ? "off" : "on";
      setLight(nxt);
      var msg = body.getAttribute("data-scene") === "tokyo"
        ? (nxt === "off" ? "🌙 已关台灯 · 切入东京冬夜纯霓虹雨景" : "💡 已开台灯 · 暖金桌面光影")
        : (nxt === "off" ? "🌙 已熄顶灯 · 切入深夜黄铜台灯微光" : "💡 已开画廊顶灯 · 银座全光影");
      showToast(msg, 2200);
    }});
  }}

  // Clickable Baccarat Whisky Glass Hotspot
  var hsWhisky = document.getElementById("hsWhisky");
  var causticPulse = document.getElementById("causticPulse");
  if (hsWhisky) {{
    hsWhisky.addEventListener("click", function () {{
      playFoley("whisky");
      if (causticPulse) {{
        causticPulse.classList.add("is-clink");
        setTimeout(function () {{ causticPulse.classList.remove("is-clink"); }}, 520);
      }}
      showToast("🥃 山崎 18 年单一麦芽 · 牌桌之外，保持清醒", 2400);
    }});
  }}

  // Clickable Casino Chips & Dice Hotspot
  var hsChips = document.getElementById("hsChips");
  if (hsChips) {{
    hsChips.addEventListener("click", function () {{
      playFoley("chip");
      var q = QUOTES[quoteIdx % QUOTES.length];
      quoteIdx += 1;
      showToast("🎲 「" + q + "」", 4400);
    }});
  }}

  // ---------- 3D PHYSICAL BOOK-OPENING CHOREOGRAPHY INTO INDEX.HTML ----------
  var isOpening = false;
  function launchBookOpen(href) {{
    if (isOpening) return;
    isOpening = true;
    playFoley("page");
    try {{ sessionStorage.setItem("dr-from-book-open", "1"); }} catch (e) {{}}

    var theater = document.getElementById("bookOpenTheater");
    var veil = document.getElementById("pageVeil");
    if (!theater) {{
      window.location.href = href;
      return;
    }}
    theater.classList.add("is-active");
    setTimeout(function () {{ theater.classList.add("is-swing"); }}, 140);
    setTimeout(function () {{ theater.classList.add("is-enter"); }}, 460);
    setTimeout(function () {{ if (veil) veil.classList.add("is-show"); }}, 580);
    setTimeout(function () {{ window.location.href = href; }}, 820);
  }}

  // Book Hover Plaque Update + Click Actions
  document.querySelectorAll(".book-slot").forEach(function (slot) {{
    var idx = Number(slot.getAttribute("data-idx") || 0);
    var meta = BOOKS_META[idx] || BOOKS_META[0];
    slot.addEventListener("mouseenter", function () {{
      if (capNo) capNo.textContent = meta.no;
      if (capTitle) capTitle.textContent = meta.title;
      if (capMeta) capMeta.textContent = meta.meta;
    }});
    slot.addEventListener("focus", function () {{
      if (capNo) capNo.textContent = meta.no;
      if (capTitle) capTitle.textContent = meta.title;
      if (capMeta) capMeta.textContent = meta.meta;
    }});
    slot.addEventListener("click", function () {{
      if (meta.live && meta.href) {{
        launchBookOpen(meta.href);
      }} else {{
        playFoley("seal");
        slot.classList.remove("is-recoil");
        void slot.offsetWidth;
        slot.classList.add("is-recoil");
        showToast(
          "🔴 " + meta.no + " 火漆封存中 · 关注 <a href='" + X_URL + "' target='_blank' rel='noopener noreferrer'>𝕏 " + X_HANDLE + "</a> 第一时间启封",
          3600
        );
      }}
    }});
  }});

  document.querySelectorAll("[data-open-hero]").forEach(function (btn) {{
    btn.addEventListener("click", function () {{ launchBookOpen("index.html"); }});
  }});

  // ---------- MOUSE 2.5D PARALLAX & DYNAMIC METALLIC GOLD-FOIL SHEEN ----------
  var targetPx = 0, targetPy = 0, curPx = 0, curPy = 0;
  var bookSlots = Array.prototype.slice.call(document.querySelectorAll(".book-slot"));

  window.addEventListener("mousemove", function (e) {{
    if (window.innerWidth <= 820) return;
    var nx = (e.clientX / window.innerWidth) - 0.5;
    var ny = (e.clientY / window.innerHeight) - 0.5;
    targetPx = nx;
    targetPy = ny;
    var sheenPct = (20 + (nx + 0.5) * 65).toFixed(1) + "%";
    for (var i = 0; i < bookSlots.length; i++) {{
      bookSlots[i].style.setProperty("--sheen-x", sheenPct);
    }}
  }}, {{ passive: true }});

  // ---------- REAL-TIME REFRACTIVE WINTER RAINDROP PHYSICS ENGINE (TOKYO 45F GLASS) ----------
  var rainCanvas = document.getElementById("rainCanvas");
  var dustCanvas = document.getElementById("dustCanvas");
  var bgTokyo = document.getElementById("tokyoBgImg");
  var stormFlash = document.getElementById("stormFlash");

  var rCtx = rainCanvas ? rainCanvas.getContext("2d") : null;
  var dCtx = dustCanvas ? dustCanvas.getContext("2d") : null;
  var sampCanvas = document.createElement("canvas");
  sampCanvas.width = 1440; sampCanvas.height = 495;
  var sampReady = false;

  function buildSampler() {{
    if (!bgTokyo || !bgTokyo.complete || !bgTokyo.naturalWidth) return;
    var sctx = sampCanvas.getContext("2d");
    sctx.drawImage(bgTokyo, 0, 0, 1440, 810);
    sampReady = true;
  }}
  if (bgTokyo) {{
    if (bgTokyo.complete) buildSampler();
    bgTokyo.addEventListener("load", buildSampler);
  }}

  function isGlassX(x) {{
    return !((x > 348 && x < 418) || (x > 1022 && x < 1090));
  }}

  // Pre-seed living glass droplets & trickling runners so frame 1 is already rich!
  var staticBeads = [];
  for (var i = 0; i < 145; i++) {{
    var bx = Math.random() * 1440;
    if (!isGlassX(bx)) continue;
    staticBeads.push({{
      x: bx,
      y: Math.random() * 485,
      r: 1.0 + Math.pow(Math.random(), 2.2) * 2.7
    }});
  }}

  var runners = [];
  function makeRunner(randomY) {{
    var rx = 30 + Math.random() * 1380;
    while (!isGlassX(rx)) rx = 30 + Math.random() * 1380;
    var sy = randomY ? Math.random() * 420 : (6 + Math.random() * 120);
    var trail = [{{ x: rx, y: sy }}];
    var steps = randomY ? Math.floor(4 + Math.random() * 10) : 0;
    var cy = sy, cx = rx;
    for (var s = 0; s < steps; s++) {{
      cy += 11 + Math.random() * 8;
      cx += (Math.random() - 0.5) * 3.8;
      if (cy < 486) trail.push({{ x: cx, y: cy }});
    }}
    return {{
      x: cx,
      y: cy,
      r: 2.5 + Math.random() * 2.8,
      vy: 0.25 + Math.random() * 0.72,
      pause: Math.random() * 60,
      trail: trail
    }};
  }}
  for (var j = 0; j < 22; j++) runners.push(makeRunner(true));

  var dustMotes = [];
  for (var k = 0; k < 20; k++) {{
    dustMotes.push({{
      x: 110 + Math.random() * 360,
      y: 360 + Math.random() * 280,
      r: 0.55 + Math.random() * 0.9,
      vx: (Math.random() - 0.5) * 0.14,
      vy: -0.05 - Math.random() * 0.12,
      a: 0.10 + Math.random() * 0.14,
      phase: Math.random() * Math.PI * 2
    }});
  }}

  var nextStormAt = performance.now() + 18000 + Math.random() * 14000;

  function tick(now) {{
    // Smooth 2.5D desktop camera parallax
    if (window.innerWidth > 820 && stageWorld) {{
      curPx += (targetPx - curPx) * 0.05;
      curPy += (targetPy - curPy) * 0.05;
      var tx = (-curPx * 14).toFixed(2);
      var ty = (-curPy * 8).toFixed(2);
      stageWorld.style.transform = "translate(calc(-50% + " + tx + "px), calc(-50% + " + ty + "px)) scale(1.018)";
    }}

    var sc = body.getAttribute("data-scene");
    var lt = body.getAttribute("data-light");

    if (sc === "tokyo" && rCtx) {{
      var W = 1440, H = 495;
      rCtx.clearRect(0, 0, W, H);

      // Subtle distant falling rain threads
      rCtx.save();
      rCtx.strokeStyle = lt === "off" ? "rgba(198, 226, 255, 0.11)" : "rgba(195, 220, 248, 0.075)";
      rCtx.lineWidth = 0.8;
      var tOff = (now * 0.38) % H;
      for (var s = 0; s < 42; s++) {{
        var sx = ((s * 97.3 + now * 0.02) % W);
        if (!isGlassX(sx)) continue;
        var sy = ((s * 73.1 + tOff * (1 + (s % 3) * 0.25)) % H);
        var sl = 22 + (s % 4) * 11;
        rCtx.beginPath();
        rCtx.moveTo(sx, sy);
        rCtx.lineTo(sx - sl * 0.14, sy + sl);
        rCtx.stroke();
      }}
      rCtx.restore();

      // Static glistening condensation beads
      for (var b = 0; b < staticBeads.length; b++) {{
        var bd = staticBeads[b];
        if (sampReady) {{
          rCtx.save();
          rCtx.beginPath();
          rCtx.ellipse(bd.x, bd.y, bd.r * 0.92, bd.r * 1.08, 0, 0, Math.PI * 2);
          rCtx.clip();
          rCtx.drawImage(sampCanvas, bd.x - bd.r * 4, bd.y - bd.r * 4, bd.r * 8, bd.r * 8, bd.x - bd.r, bd.y - bd.r, bd.r * 2, bd.r * 2);
          rCtx.fillStyle = "rgba(215, 232, 250, 0.10)";
          rCtx.fill();
          rCtx.restore();
        }}
        rCtx.beginPath();
        rCtx.arc(bd.x - bd.r * 0.26, bd.y - bd.r * 0.28, Math.max(0.5, bd.r * 0.24), 0, Math.PI * 2);
        rCtx.fillStyle = "rgba(255, 250, 242, 0.68)";
        rCtx.fill();
      }}

      // Living gravity-driven sliding raindrop runners with optical lens refraction!
      for (var r = 0; r < runners.length; r++) {{
        var dr = runners[r];
        if (dr.pause > 0) {{
          dr.pause -= 1;
        }} else {{
          dr.y += dr.vy;
          dr.x += (Math.random() - 0.5) * 0.42;
          if (dr.trail.length === 0 || dr.y - dr.trail[dr.trail.length - 1].y > 10) {{
            dr.trail.push({{ x: dr.x, y: dr.y }});
            if (dr.trail.length > 22) dr.trail.shift();
          }}
          if (Math.random() < 0.012) dr.pause = 20 + Math.random() * 55;
        }}
        if (dr.y > H - 6 || !isGlassX(dr.x)) {{
          runners[r] = makeRunner(false);
          dr = runners[r];
        }}

        if (dr.trail.length > 1) {{
          rCtx.save();
          rCtx.beginPath();
          rCtx.moveTo(dr.trail[0].x, dr.trail[0].y);
          for (var p = 1; p < dr.trail.length; p++) rCtx.lineTo(dr.trail[p].x, dr.trail[p].y);
          rCtx.lineTo(dr.x, dr.y);
          var tg = rCtx.createLinearGradient(0, dr.trail[0].y, 0, dr.y);
          tg.addColorStop(0, "rgba(195, 220, 245, 0)");
          tg.addColorStop(0.55, "rgba(210, 228, 248, 0.08)");
          tg.addColorStop(1, "rgba(235, 245, 255, 0.19)");
          rCtx.strokeStyle = tg;
          rCtx.lineWidth = dr.r * 0.34;
          rCtx.lineCap = "round";
          rCtx.stroke();
          rCtx.restore();
        }}

        // Lens-refracted tear-shaped water head
        rCtx.save();
        rCtx.beginPath();
        rCtx.ellipse(dr.x, dr.y, dr.r * 0.88, dr.r * 1.16, 0, 0, Math.PI * 2);
        rCtx.clip();
        if (sampReady) {{
          rCtx.save();
          rCtx.translate(dr.x, dr.y);
          rCtx.scale(1, -1);
          rCtx.drawImage(sampCanvas, dr.x - dr.r * 5, dr.y - dr.r * 5, dr.r * 10, dr.r * 10, -dr.r * 1.2, -dr.r * 1.3, dr.r * 2.4, dr.r * 2.6);
          rCtx.restore();
        }}
        var dg = rCtx.createRadialGradient(dr.x - dr.r * 0.25, dr.y - dr.r * 0.35, dr.r * 0.1, dr.x, dr.y, dr.r * 1.2);
        dg.addColorStop(0, "rgba(255, 255, 255, 0.44)");
        dg.addColorStop(0.45, "rgba(180, 210, 240, 0.06)");
        dg.addColorStop(0.85, "rgba(255, 200, 145, 0.25)");
        dg.addColorStop(1, "rgba(8, 16, 26, 0.62)");
        rCtx.fillStyle = dg;
        rCtx.fillRect(dr.x - dr.r * 1.3, dr.y - dr.r * 1.4, dr.r * 2.6, dr.r * 2.8);
        rCtx.restore();

        rCtx.beginPath();
        rCtx.arc(dr.x - dr.r * 0.26, dr.y - dr.r * 0.36, Math.max(0.8, dr.r * 0.23), 0, Math.PI * 2);
        rCtx.fillStyle = "rgba(255, 252, 246, 0.85)";
        rCtx.fill();
      }}

      // Ultra-subtle rare far-horizon winter storm shimmer (~every 24-34s)
      if (stormFlash && now > nextStormAt) {{
        nextStormAt = now + 22000 + Math.random() * 16000;
        stormFlash.classList.add("is-flash");
        setTimeout(function () {{ stormFlash.classList.remove("is-flash"); }}, 150);
        setTimeout(function () {{
          stormFlash.classList.add("is-flash");
          setTimeout(function () {{ stormFlash.classList.remove("is-flash"); }}, 95);
        }}, 240);
      }}
    }}

    if (sc === "ginza" && dCtx) {{
      dCtx.clearRect(0, 0, 1440, 810);
      for (var m = 0; m < dustMotes.length; m++) {{
        var dm = dustMotes[m];
        dm.x += dm.vx + Math.sin(now * 0.0006 + dm.phase) * 0.06;
        dm.y += dm.vy;
        if (dm.y < 340) dm.y = 650;
        if (dm.x < 90) dm.x = 460;
        if (dm.x > 470) dm.x = 100;
        var g = dCtx.createRadialGradient(dm.x, dm.y, 0, dm.x, dm.y, dm.r * 2.4);
        var mult = lt === "off" ? 1.25 : 0.9;
        g.addColorStop(0, "rgba(255, 222, 160, " + (dm.a * mult).toFixed(3) + ")");
        g.addColorStop(1, "rgba(255, 200, 120, 0)");
        dCtx.fillStyle = g;
        dCtx.beginPath();
        dCtx.arc(dm.x, dm.y, dm.r * 2.4, 0, Math.PI * 2);
        dCtx.fill();
      }}
    }}

    requestAnimationFrame(tick);
  }}
  requestAnimationFrame(tick);

  // ---------- CLOUDFLARE WORKER LIVE VISITOR STATS ----------
  var apiBase = (body.getAttribute("data-stats-api") || "").replace(/\\/+$/, "");
  var statText = document.getElementById("studyStatText");
  if (apiBase && statText) {{
    var sid = "";
    try {{
      sid = localStorage.getItem("mag-reader-sid");
      if (!sid) {{
        sid = "r" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
        localStorage.setItem("mag-reader-sid", sid);
      }}
    }} catch (e) {{
      sid = "r" + Math.random().toString(36).slice(2, 10);
    }}
    var statsUrl = apiBase.indexOf("/api/stats") >= 0 ? apiBase : (apiBase + "/api/stats");
    fetch(statsUrl + "?page=bookshelf&sid=" + encodeURIComponent(sid) + "&hit=1", {{ mode: "cors" }})
      .then(function (r) {{ return r.ok ? r.json() : null; }})
      .then(function (d) {{
        if (!d) return;
        var pv = Number(d.page_views || d.site_views || 0);
        var on = Number(d.site_online || d.page_online || 0);
        var parts = [];
        if (pv > 0) parts.push("👁 " + pv.toLocaleString() + " 次到访");
        if (on > 0) parts.push(on + " 人在书房");
        if (parts.length) statText.textContent = parts.join(" · ");
      }})
      .catch(function () {{}});
  }}
}})();
</script>
</body>
</html>
"""
