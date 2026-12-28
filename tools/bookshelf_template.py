#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Standalone Architectural Sanctuary Bookshelf HTML generator (WebGL GLSL Rain-on-Glass Refraction, Dual Rooms x Dual Pixel-Locked Lighting, 1.25px SVG Luxury UI, Spring 3D Book Tilt, 3D Book-Opening Choreography, Mobile Performance Governance)."""

from __future__ import annotations
import html
import json


# 1.25px Architectural Monochrome SVG Icons (Zero cartoon OS emojis in luxury UI!)
ICO_SALON = '<svg class="ui-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7.5C3 4.8 5.2 3 8 3s5 1.8 5 4.5H3Z"/><path d="M8 7.5V13"/><path d="M5.2 13h5.6"/></svg>'
ICO_RAIN = '<svg class="ui-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2.2C8 2.2 4.2 6.8 4.2 9.5a3.8 3.8 0 0 0 7.6 0C11.8 6.8 8 2.2 8 2.2Z"/><path d="M6.4 10.2a1.7 1.7 0 0 0 1.4 1.3"/></svg>'
ICO_LAMP_ON = '<svg class="ui-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="2.7"/><path d="M8 2v1.6M8 12.4V14M2 8h1.6M12.4 8H14M3.8 3.8l1.1 1.1M11.1 11.1l1.1 1.1M12.2 3.8l-1.1 1.1M4.9 11.1l-1.1 1.1"/></svg>'
ICO_MOON = '<svg class="ui-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.8 9.8A5.2 5.2 0 0 1 6.2 3.2a5.2 5.2 0 1 0 6.6 6.6Z"/></svg>'
ICO_MUTE = '<svg class="ui-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6.2h2.6L9 3.4v9.2L5.6 9.8H3V6.2Z"/><path d="M11.5 6.2l2.6 3.6M14.1 6.2l-2.6 3.6"/></svg>'
ICO_SOUND = '<svg class="ui-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6.2h2.6L9 3.4v9.2L5.6 9.8H3V6.2Z"/><path d="M11.3 5.8a3.2 3.2 0 0 1 0 4.4"/><path d="M13 4.2a5.5 5.5 0 0 1 0 7.6"/></svg>'
ICO_GLASS = '<svg class="ui-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 3.5h9l-.9 9.2a1.2 1.2 0 0 1-1.2 1.1H5.6a1.2 1.2 0 0 1-1.2-1.1L3.5 3.5Z"/><path d="M4.1 8.5h7.8"/></svg>'
ICO_CHIP = '<svg class="ui-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="5.5"/><circle cx="8" cy="8" r="2.7"/><path d="M8 2.5v1.6M8 11.9v1.6M2.5 8h1.6M11.9 8h1.6"/></svg>'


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
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Newsreader:ital,opsz,wght@0,6..72,400..600;1,6..72,400&family=Noto+Serif+SC:wght@500;600;700;900&display=swap">
<link rel="preload" as="image" href="./assets/study/book01_tokeru_real.webp" fetchpriority="high">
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

  /* Crisp 1.25px Champagne-Gold Monochrome Icons */
  .ui-ico {{
    width: 13px;
    height: 13px;
    flex: 0 0 auto;
    display: inline-block;
    vertical-align: -2px;
    opacity: 0.88;
  }}

  /* ---------- DARKROOM FILM-DEVELOPING ENTRY REVEAL (Zero black flash!) ---------- */
  .viewport {{
    position: fixed;
    inset: 0;
    overflow: hidden;
    background: radial-gradient(ellipse 80% 70% at 50% 45%, #161210 0%, #060504 100%);
  }}
  .stage-world {{
    position: absolute;
    left: 50%;
    /* CSS follows the viewport even before a folding device fires resize. */
    --vh-full:100vh;
    --stage-w:min(clamp(100vw, calc(var(--vh-full) * .545), 106.8vw), calc(var(--vh-full) * 1.9));
    --stage-h:calc(var(--stage-w) * .5625);
    --ground:min(calc(var(--vh-full) * .825), calc(var(--vh-full) * .48 + 25.5vw), calc(var(--stage-w) * .98 + 108px));
    --stage-top:min(calc((var(--vh-full) - var(--stage-h)) * .5), calc(var(--vh-full) - var(--stage-h) * .94 - var(--footer-gap, 0px)));
    --title-center:max(var(--title-min, 94px), calc(var(--vh-full) * var(--title-ratio, .205)));
    --title-y:calc(var(--title-center) - var(--stage-top));
    top:calc(var(--stage-top) + var(--stage-h) * .5);
    width:var(--stage-w);
    height:var(--stage-h);
    transform: translate(-50%, -50%);
    opacity: 0;
    filter: brightness(0.75);
    transition: opacity 0.85s cubic-bezier(0.22, 1, 0.36, 1), filter 1.1s ease-out;
    will-change: transform, opacity;
  }}
  @supports (height:100dvh) {{
    .stage-world {{ --vh-full:100dvh; }}
  }}
  @media (max-aspect-ratio:8/5) {{
    .stage-world {{ --stage-top:calc(var(--ground) - var(--stage-h) * .85); }}
  }}
  @media (max-width:820px) and (orientation:portrait) {{
    .stage-world {{ --title-min:135px; }}
  }}
  @media (max-aspect-ratio:7/10) {{
    .stage-world {{ --title-ratio:.246; }}
  }}
  @media (max-height:520px) {{
    .stage-world {{ --title-min:69px; --title-ratio:.23; --footer-gap:22px; }}
  }}
  body.is-developed .stage-world {{
    opacity: 1;
    filter: none;
  }}

  /* Scene lighting plates */
  .scene-bg {{
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: fill;
    opacity: 0;
    pointer-events: none;
  }}
  .scene-bg.is-under {{ opacity:1; }}
  .scene-bg.is-shown {{ opacity:1; z-index:1; }}

  /* Distant winter storm ambient sky flash layer (Tokyo Rain only, ultra-subtle!) */
  .storm-flash {{
    position: absolute;
    inset: 0;
    height: 62%;
    background: radial-gradient(ellipse 75% 85% at 52% 24%, rgba(168, 206, 255, 0.28), rgba(110, 155, 220, 0.06) 55%, transparent 100%);
    opacity: 0;
    pointer-events: none;
    z-index: 4;
    mix-blend-mode: screen;
    transition: opacity 0.14s ease-out;
  }}
  .storm-flash.is-flash {{ opacity: 1; }}

  /* Subtle Tokyo Tower red aviation beacon pulse */
  .tower-beacon {{
    position: absolute;
    left: 63.75%;
    top: 2.35%;
    width: 11px;
    height: 11px;
    transform: translate(-50%, -50%);
    border-radius: 50%;
    background: radial-gradient(circle, rgba(255, 84, 54, 0.95) 0%, rgba(255, 68, 42, 0.32) 45%, transparent 72%);
    z-index: 7;
    pointer-events: none;
    opacity: 0;
    animation: beaconPulse 3.8s ease-in-out infinite;
  }}
  body[data-scene="tokyo"] .tower-beacon {{ opacity: 1; }}
  @keyframes beaconPulse {{
    0%, 100% {{ transform: translate(-50%, -50%) scale(0.65); filter: brightness(0.45); }}
    50% {{ transform: translate(-50%, -50%) scale(1.25); filter: brightness(1.35); }}
  }}

  /* Subtle Warm Desk-Lamp Dust Motes (Ginza desktop only) */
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
  body[data-scene="ginza"] canvas#dustCanvas,
  body[data-scene="tokyo"][data-light="on"] canvas#dustCanvas {{ opacity: 1; }}

  /* Whisky Caustic Shimmer Pulse Overlay */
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
    opacity: 0.14;
    transition: opacity 0.45s ease, transform 0.6s ease;
    animation: causticBreathe 5.8s ease-in-out infinite;
  }}
  body[data-scene="tokyo"] .caustic-pulse {{ left: 74.5%; top: 62%; }}
  .caustic-pulse.is-clink {{
    opacity: 0.85 !important;
    transform: scale(1.18);
  }}
  @keyframes causticBreathe {{
    0%, 100% {{ opacity: 0.11; transform: scale(0.98); }}
    50% {{ opacity: 0.22; transform: scale(1.03); }}
  }}

  /* ---------- INVISIBLE TACTILE HOTSPOTS OVER REAL PHOTOGRAPHED OBJECTS ---------- */
  .room-hotspot {{
    position: absolute;
    z-index: 18;
    background: transparent;
    border: none;
    cursor: pointer;
    border-radius: 14px;
  }}
  .room-hotspot:focus-visible {{ outline: 1px solid rgba(235, 194, 122, 0.7); }}
  .hotspot-tip {{
    position: absolute;
    left: 50%;
    top: -10px;
    transform: translate(-50%, -100%) translateY(4px);
    white-space: nowrap;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 11px;
    border-radius: 999px;
    font-family: "Inter", "PingFang SC", sans-serif;
    font-size: 11px;
    letter-spacing: 0.06em;
    color: #f6efe4;
    background: rgba(10, 9, 8, 0.84);
    border: 1px solid rgba(226, 188, 128, 0.24);
    backdrop-filter: blur(10px);
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.22s ease, transform 0.22s ease;
  }}
  .room-hotspot:hover .hotspot-tip {{
    opacity: 1;
    transform: translate(-50%, -100%) translateY(0);
  }}
  .hs-lamp {{ left: 5%; top: 36%; width: 17%; height: 42%; }}
  body[data-scene="tokyo"] .hs-lamp {{ left: 6.5%; top: 22%; width: 18%; height: 55%; }}
  .hs-whisky {{ left: 68%; top: 61%; width: 10%; height: 24%; }}
  body[data-scene="tokyo"] .hs-whisky {{ left: 75.5%; top: 61%; width: 9%; height: 22%; }}
  .hs-chips {{ left: 77.5%; top: 71%; width: 14%; height: 17%; }}
  body[data-scene="tokyo"] .hs-chips {{ left: 82%; top: 71%; width: 13%; height: 17%; }}

  /* ---------- CURATED BOOKS STAGE ON THE HAND-STITCHED ITALIAN SADDLE-LEATHER BLOTTER ---------- */
  .books-stage {{
    pointer-events:none;
    position: absolute;
    left: 22.6%;
    bottom: 15.3%;
    width: 44.2%;
    height: 32%;
    z-index: 19;
    display: flex;
    align-items: flex-end;
    justify-content: flex-start;
    gap: 2.3%;
    perspective: 1500px;
  }}

  .book-slot {{
    pointer-events:auto;
    position: relative;
    cursor: pointer;
    transform-origin: bottom center;
    transform-style: preserve-3d;
    background: transparent;
    border: none;
    padding: 0;
    transition: transform 0.42s cubic-bezier(0.22, 1, 0.36, 1);
    will-change: transform;
  }}
  .book-slot.is-tilting {{ transition: transform 0.08s linear; }}
  .book-slot:focus-visible {{ outline: none; }}

  .book-slot.hero-book {{
    width: 24.0%;
    margin-bottom: -3.6%;
    margin-right: 2.5%;
    z-index: 6;
  }}
  .book-slot.hero-book .book-img {{ width: 100%; height: auto; }}

  .book-slot.sealed-book {{
    height: 78.5%;
    width: auto;
    margin-bottom: 1.9%;
    z-index: 4;
  }}
  .book-slot.sealed-book .book-img {{ height: 100%; width: auto; }}

  .book-slot.hero-book:hover,
  .book-slot.hero-book:focus-visible {{ z-index: 12; }}
  .book-slot.sealed-book:hover,
  .book-slot.sealed-book:focus-visible {{ z-index: 10; }}
  .book-slot.is-recoil {{
    animation: waxRecoil 0.36s cubic-bezier(0.36, 0.07, 0.19, 0.97);
  }}
  @keyframes waxRecoil {{
    0%, 100% {{ transform: translate3d(0, -10px, 18px) rotate(0deg); }}
    22% {{ transform: translate3d(-4px, -10px, 18px) rotate(-1.4deg); }}
    48% {{ transform: translate3d(4px, -10px, 18px) rotate(1.2deg); }}
    74% {{ transform: translate3d(-2px, -10px, 18px) rotate(-0.6deg); }}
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
  .book-slot:hover .book-ao {{ opacity: 0.52; transform: scale(0.90); }}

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
  .book-slot:hover .book-cast {{ opacity: 0.46; transform: translateY(10px) scale(1.06); }}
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

  /* ZERO-ARTIFACT ALPHA-MASKED DYNAMIC LIGHTING & POINTER-TRACKING METALLIC FOIL SWEEP */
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
    background:
      radial-gradient(circle 160px at var(--sheen-x, 38%) var(--sheen-y, 32%), rgba(255, 232, 180, 0.28), transparent 68%),
      linear-gradient(
        118deg,
        rgba(255, 220, 160, 0.14) 0%,
        transparent 28%,
        rgba(255, 240, 200, 0.0) calc(var(--sheen-x, 38%) - 14%),
        rgba(255, 234, 182, 0.24) var(--sheen-x, 38%),
        rgba(255, 240, 200, 0.0) calc(var(--sheen-x, 38%) + 14%),
        rgba(4, 2, 1, 0.22) 100%
      );
    mix-blend-mode: soft-light;
    opacity: 0.82;
    transition: opacity 0.6s ease;
  }}
  body[data-scene="tokyo"][data-light="off"] .book-foil-sheen {{
    background:
      radial-gradient(circle 160px at var(--sheen-x, 50%) var(--sheen-y, 30%), rgba(188, 222, 255, 0.24), transparent 70%),
      linear-gradient(
        148deg,
        rgba(140, 192, 250, 0.20) 0%,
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

  /* ---------- CINEMA OVERLAY UI (Fixed to Viewport — 1.25px Architectural Luxury Style!) ---------- */
  .cinema-vignette {{
    position: fixed;
    inset: 0;
    pointer-events: none;
    z-index: 20;
    background:
      linear-gradient(180deg, rgba(5,4,3,0.74) 0%, rgba(5,4,3,0.16) 11%, transparent 25%, transparent 86%, rgba(4,3,2,0.86) 100%),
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
    font-size: 11.2px;
    letter-spacing: 0.13em;
    color: rgba(244, 237, 226, 0.72);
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
    background: rgba(10, 9, 8, 0.66);
    border: 1px solid rgba(226, 192, 134, 0.16);
    backdrop-filter: blur(14px);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.44);
  }}
  .ctrl-btn {{
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 12px;
    border-radius: 999px;
    font-family: inherit;
    font-size: 11px;
    letter-spacing: 0.06em;
    color: rgba(244, 237, 226, 0.62);
    border: none;
    background: transparent;
    cursor: pointer;
    white-space: nowrap;
    transition: all 0.28s ease;
  }}
  .ctrl-btn:hover {{ color: #fff8ed; }}
  .ctrl-btn.active {{
    background: rgba(214, 174, 108, 0.22);
    color: #f6e1b8;
    box-shadow: inset 0 0 0 1px rgba(226, 188, 122, 0.42);
  }}
  body[data-scene="tokyo"] .ctrl-btn.active {{
    background: rgba(132, 172, 214, 0.20);
    color: #e4f0ff;
    box-shadow: inset 0 0 0 1px rgba(164, 202, 238, 0.38);
  }}
  .ctrl-btn.icon-only {{ padding: 5px 9px; }}

  .topbar-right {{
    display: flex;
    align-items: center;
    gap: 16px;
    white-space: nowrap;
  }}
  .jst-clock {{
    font-family: ui-monospace, Menlo, monospace;
    font-size: 10.5px;
    letter-spacing: 0.14em;
    color: rgba(226, 196, 146, 0.72);
  }}
  body[data-scene="tokyo"] .jst-clock {{ color: rgba(186, 210, 234, 0.78); }}
  .stat-pill {{
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 11px;
    letter-spacing: 0.04em;
    color: rgba(244, 237, 226, 0.66);
  }}
  .stat-dot {{
    display: inline-block; width: 5.5px; height: 5.5px; border-radius: 50%;
    background: #52c987;
    box-shadow: 0 0 8px rgba(82, 201, 135, 0.8);
  }}
  .x-link {{
    color: rgba(244, 237, 226, 0.76);
    text-decoration: none;
    transition: color 0.2s ease;
  }}
  .x-link:hover {{ color: #f4cc82; }}

  /* Exhibition Header Inside Stage-World */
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
    font-size: 11px; letter-spacing: 0.06em; color: rgba(244, 237, 226, 0.68);
    padding: 6px 14px; border-radius: 999px;
    border: 1px solid rgba(226, 192, 134, 0.16);
    background: rgba(8, 7, 6, 0.64);
    backdrop-filter: blur(10px);
    white-space: nowrap;
  }}

  /* Whisper-quiet Toast */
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
    background: rgba(12, 10, 9, 0.90);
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
    background: rgba(6, 5, 4, 0.84);
    backdrop-filter: blur(14px);
  }}
  .open-book-rig {{
    position: relative;
    width: min(300px, 68vw);
    aspect-ratio: 384 / 620;
    transform-style: preserve-3d;
    transform: scale(0.76) translateY(24px);
    transition: transform 0.46s cubic-bezier(0.22, 1, 0.36, 1);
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
    transition: transform 0.40s cubic-bezier(0.22, 1, 0.36, 1);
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
    transition: transform 0.62s cubic-bezier(0.32, 0.04, 0.18, 1), opacity 0.42s ease;
    will-change: transform;
  }}
  .open-book-cover-leaf img {{
    width: 100%; height: 100%; object-fit: contain; display: block;
    filter: drop-shadow(0 24px 48px rgba(0, 0, 0, 0.72));
  }}
  .book-open-theater.is-swing .open-book-cover-leaf {{
    transform: rotateY(-136deg);
    opacity: 0.14;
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
    transition: opacity 0.26s ease;
  }}
  body[data-paper-veil="dark"] .page-veil {{ background: #141210; }}
  .page-veil.is-show {{ opacity: 1; }}

  /* The desk is always framed in the original 16:9 coordinate system.
     The tall plates add ceiling and floor beyond it, without enlarging the desk. */
  .room-art {{ position:absolute; inset:0; pointer-events:none; }}
  @media (min-aspect-ratio:19/10) {{
    .room-art {{ mask-image:linear-gradient(to right,transparent,black 6%,black 94%,transparent); }}
  }}
  .rain-window {{ position:absolute; inset:0; z-index:6; pointer-events:none; }}
  .shelf-action {{ display:none; }}
  .book-slot:focus-visible {{ outline:1px solid #e1c38d; outline-offset:5px; }}
  .book-slot .book-img {{ max-width:100%; }}
  .book-slot.hero-book {{ flex-shrink:0; }}
  .topbar {{ gap:10px; }}
  .viewport {{ background:#0d0b09; }}
  .study-toast {{ width:max-content; }}
  .brand strong, .stat-pill, .ctrl-btn, .x-link {{ white-space:nowrap; }}
  .room-art[data-plate="tall"] {{
    top:-89.0625%;
    height:266.66667%;
    bottom:auto;
  }}
  .room-art[data-plate="tall"] .scene-bg[class*="bg-ginza"] {{ top:-2.28%; }}
  .room-art[data-plate="tall"] .tower-beacon {{ left:63.92%; top:34.1%; }}
  .room-art[data-plate="tall"] .storm-flash {{ height:56.2%; }}
  .room-art[data-plate="tall"]::after {{
    content:""; position:absolute; inset:-3% 0;
    background:linear-gradient(to bottom, #0d0b09 2.9%,transparent 9%,transparent 90%,#0d0b09 97%);
    z-index:8;
  }}
  body[data-format="tall"] .books-stage {{ gap:2.1%; }}
  body[data-format="tall"] .book-slot.hero-book {{ width:27.5%; margin-bottom:-4%; }}
  body[data-format="tall"] .books-stage .sealed-book {{ height:74%; }}
  body[data-format="tall"] .editorial-head {{
    top:var(--title-y); text-align:center; width:64%; left:50%;
    transform:translate(-50%, -50%); transition:none;
  }}
  body[data-format="tall"] .editorial-head h1 {{
    font-size:clamp(25px,4.6vw,42px); letter-spacing:.13em;
    text-shadow:0 2px 6px #080f1a8c, 0 5px 28px #050507a8;
  }}
  body[data-format="tall"] .editorial-head h1 .sub-title {{
    font-size:clamp(14px,2.4vw,20px); letter-spacing:.24em; margin-top:6px;
  }}
  body[data-format="tall"] .editorial-head .kicker {{ font-size:clamp(9px,1.3vw,11px); }}
  body[data-format="tall"] .editorial-head p {{ display:none; }}
  @media (max-width:1250px) {{
    .topbar {{ padding:0 20px; }}
    .brand span, .hint-pill {{ display:none; }}
    .jst-clock {{ display:none; }}
    .bottom-bar {{ left:20px; right:20px; }}
  }}
  @media (max-width:960px), (max-aspect-ratio: 6/5) {{
    .topbar {{
      padding:max(12px,env(safe-area-inset-top)) 4% 14px; height:auto;
      flex-wrap:wrap; align-items:center; row-gap:10px;
      background:linear-gradient(#080808a6,transparent);
    }}
    .brand {{ font-size:10px; gap:6px; }}
    .topbar-right {{ font-size:10px; gap:10px; }}
    .stat-pill {{ font-size:10px; }}
    .controls-center {{ gap:6px; justify-content:center; }}
    .pill-group {{ padding:3px; }}
    .ctrl-btn {{ min-height:32px; padding:6px 10px; font-size:12px; gap:5px; letter-spacing:.01em; }}
    .ctrl-btn.icon-only {{ width:34px; height:32px; }}
    .book-slot, .room-hotspot, .ctrl-btn, .shelf-action {{ -webkit-tap-highlight-color:transparent; touch-action:manipulation; }}
    .room-hotspot .hotspot-tip, .hint-pill, .jst-clock, .brand span, .caustic-pulse {{ display:none; }}
    .study-toast {{ bottom:max(20px,env(safe-area-inset-bottom)); border-radius:12px; }}
    .book-reflection, .book-foil-sheen {{ display:none; }}
    .book-cast {{ height:10px; filter:blur(3px); }}
    .book-slot.hero-book .book-cast {{ height:12px; }}
    .book-slot.hero-book .book-ao,.book-slot.sealed-book .book-ao {{ height:6px; filter:blur(1.5px); }}
    .books-stage {{ touch-action:pan-y; pointer-events:auto; }}
    .book-caption {{ justify-content:center; gap:6px 12px; text-align:center; }}
    .cap-title {{ font-size:14px; }}
    .bottom-bar {{ justify-content:center; bottom:max(10px,env(safe-area-inset-bottom)); }}
  }}
  @media (max-width:820px) and (min-height:520px) {{
    .controls-center {{ order:3; width:100%; }}
    .topbar {{ padding-inline:3%; }}
  }}
  @media (max-aspect-ratio: 6/5) {{
    .bottom-bar {{
      left:0; right:0; bottom:max(3.5vh,env(safe-area-inset-bottom)); padding:0 12px;
      flex-direction:column; justify-content:center; align-items:center;
      gap:clamp(9px,1.9vh,22px); text-shadow:0 1px 5px #000;
    }}
    .book-caption {{ flex-direction:column; align-items:center; gap:6px; }}
    .cap-title {{ font-size:clamp(15px,2.5vw,21px); letter-spacing:.04em; }}
    .cap-no {{ font-size:10px; }}
    .cap-meta {{ font-size:clamp(11px,1.7vw,14px); color:#f1e8d7bf; }}
    .shelf-action {{
      display:inline-flex; gap:19px; align-items:center; justify-content:center;
      min-height:44px; min-width:154px; padding:8px 23px; border:1px solid #dfc18caa;
      border-radius:3px; color:#f6e1b9; background:#271c10a8; cursor:pointer;
      font:600 14px/1.5 "Noto Serif SC","Songti SC",serif; letter-spacing:.14em;
      pointer-events:auto; text-decoration:none; text-shadow:none;
    }}
    .shelf-action:active {{ background:#47321f; }}
    .shelf-action::after {{ content:"→"; font:18px/1 Georgia,serif; }}
    .cinema-vignette {{
      background:linear-gradient(to bottom,#08080763,transparent 22%,transparent 69%,#060503b5 100%);
    }}
    .bottom-bar .hint-pill {{ display:none; }}
    body[data-format="tall"] .books-stage {{ left:22%; width:45.6%; gap:2%; }}
    body[data-format="tall"] .books-stage .hero-book {{ width:29.5%; margin-right:1%; }}
    body[data-format="tall"] .books-stage .sealed-book {{ height:auto; width:21%; flex:none; }}
    body[data-format="tall"] .sealed-book .book-img {{ width:100%; height:auto; }}
    body[data-format="tall"] .book-slot.is-picked {{ transform:translateY(-4px) scale(1.055); z-index:8; }}
  }}
  @media (max-aspect-ratio: 2/3) {{
    body[data-format="tall"] .books-stage {{ left:19%; width:50%; }}
    body[data-format="tall"] .books-stage .hero-book {{ width:33%; margin-right:1%; }}
    body[data-format="tall"] .books-stage .sealed-book {{ width:20%; }}
    body[data-format="tall"] .editorial-head {{ width:90%; }}
    body[data-format="tall"] .editorial-head h1 {{ font-size:clamp(25px,6.8vw,34px); }}
    body[data-format="tall"] .editorial-head .kicker {{ letter-spacing:.22em; }}
    .bottom-bar {{ bottom:max(6vh,env(safe-area-inset-bottom)); }}
  }}
  @media (max-width:480px) {{
    .topbar {{ padding-inline:12px; }}
    .brand {{ font-size:9px; }}
    .ctrl-btn {{ padding-inline:8px; font-size:11.5px; gap:4px; }}
    .controls-center {{ gap:5px; }}
    .ui-ico {{ width:12px; height:12px; }}
    .cap-title {{ font-size:14.5px; }}
  }}
  @media (max-width:365px) {{
    .ctrl-btn {{ padding-inline:7px; }}
    .ctrl-btn:not(.icon-only) .ui-ico, .stat-pill {{ display:none; }}
    .cap-title {{ font-size:13px; }}
  }}
  @media (min-aspect-ratio: 1/1) and (max-aspect-ratio:6/5), (max-height:680px) {{
    .bottom-bar {{ gap:8px; bottom:max(12px,env(safe-area-inset-bottom)); }}
    .cap-no, .cap-meta {{ display:none; }}
    .book-caption {{ gap:5px; }}
    .cap-title {{ font-size:14px; }}
    .shelf-action {{ min-height:38px; font-size:13px; }}
  }}
  @media (min-aspect-ratio: 6/5) and (max-aspect-ratio: 8/5) {{
    body[data-format="tall"] .editorial-head {{ width:41%; left:49%; }}
    body[data-format="tall"] .editorial-head h1 {{ font-size:clamp(22px,2.8vw,36px); }}
    body[data-format="tall"] .editorial-head .kicker {{ font-size:10px; }}
  }}
  @media (max-height:520px), (max-width:820px) and (orientation:landscape) {{
    .topbar {{ padding:5px 10px; justify-content:center; }}
    .topbar-right, .brand, .editorial-head p, .editorial-head .kicker, .cap-meta, .hint-pill {{ display:none; }}
    .ctrl-btn {{ min-height:28px; padding:4px 8px; font-size:11px; }}
    .ctrl-btn.icon-only {{ width:30px; height:28px; }}
    .bottom-bar {{ bottom:6px; }}
    body[data-format] .editorial-head {{ top:var(--title-y); width:70%; left:50%; transform:translate(-50%,-50%); text-align:center; }}
    body[data-format] .editorial-head h1 {{ font-size:20px; margin:0; }}
    body[data-format] .editorial-head h1 .sub-title {{ font-size:12px; margin-top:2px; }}
    .cap-title {{ font-size:12px; text-shadow:0 1px 4px black; }}
    .bottom-bar {{ flex-direction:row; }}
    .shelf-action {{ min-width:0; padding:4px 8px; gap:4px; font-size:11px; white-space:nowrap; }}
  }}
  @media (prefers-reduced-motion:reduce) {{
    *, *::before, *::after {{ animation:none !important; transition:none !important; }}
  }}

</style>
</head>
<body data-scene="tokyo" data-light="on" data-stats-api="{api_esc}">

<div class="viewport">
  <div class="stage-world" id="stageWorld">
    <div class="room-art">
    <img class="scene-bg bg-ginza-warm" id="bgGinzaWarm" data-src="./assets/study/bg_ginza_warm.jpg" alt="" decoding="async">
    <img class="scene-bg bg-ginza-dim"  id="bgGinzaDim"  data-src="./assets/study/bg_ginza_dim.jpg"  alt="" decoding="async">
    <img class="scene-bg bg-tokyo-warm" id="bgTokyoWarm" data-src="./assets/study/bg_tokyo_warm.jpg" alt="" fetchpriority="high" decoding="async">
    <img class="scene-bg bg-tokyo-neon" id="bgTokyoNeon" data-src="./assets/study/bg_tokyo_neon.jpg" alt="" decoding="async">

    <!-- Real-Time Optical Layers -->
    <div class="storm-flash" id="stormFlash" aria-hidden="true"></div>
    <div class="rain-window" id="rainGlCanvas" aria-hidden="true" hidden></div>
    <div class="tower-beacon" aria-hidden="true"></div>
    </div>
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
      <button type="button" class="book-slot hero-book" data-idx="0" style="--book-mask: url('./assets/study/book01_tokeru_real.webp');" aria-label="翻开阅读《熔ける：百亿日元是如何融化在牌桌上的》">
        <span class="book-cast" aria-hidden="true"></span>
        <span class="book-ao" aria-hidden="true"></span>
        <img class="book-reflection" src="./assets/study/book01_tokeru_real.webp" alt="" aria-hidden="true">
        <img class="book-img" src="./assets/study/book01_tokeru_real.webp" alt="熔ける：百亿深渊" fetchpriority="high">
        <span class="book-foil-sheen" aria-hidden="true"></span>
      </button>

      <button type="button" class="book-slot sealed-book" data-idx="1" style="--book-mask: url('./assets/study/book02_navy_real.webp');" aria-label="未启封档案 02">
        <span class="book-cast" aria-hidden="true"></span>
        <span class="book-ao" aria-hidden="true"></span>
        <img class="book-reflection" src="./assets/study/book02_navy_real.webp" alt="" loading="lazy" aria-hidden="true">
        <img class="book-img" src="./assets/study/book02_navy_real.webp" alt="未启封档案 02" loading="lazy">
        <span class="book-foil-sheen" aria-hidden="true"></span>
      </button>

      <button type="button" class="book-slot sealed-book" data-idx="2" style="--book-mask: url('./assets/study/book03_emerald_real.webp');" aria-label="未启封档案 03">
        <span class="book-cast" aria-hidden="true"></span>
        <span class="book-ao" aria-hidden="true"></span>
        <img class="book-reflection" src="./assets/study/book03_emerald_real.webp" alt="" loading="lazy" aria-hidden="true">
        <img class="book-img" src="./assets/study/book03_emerald_real.webp" alt="未启封档案 03" loading="lazy">
        <span class="book-foil-sheen" aria-hidden="true"></span>
      </button>

      <button type="button" class="book-slot sealed-book" data-idx="3" style="--book-mask: url('./assets/study/book04_oxblood_real.webp');" aria-label="未启封档案 04">
        <span class="book-cast" aria-hidden="true"></span>
        <span class="book-ao" aria-hidden="true"></span>
        <img class="book-reflection" src="./assets/study/book04_oxblood_real.webp" alt="" loading="lazy" aria-hidden="true">
        <img class="book-img" src="./assets/study/book04_oxblood_real.webp" alt="未启封档案 04" loading="lazy">
        <span class="book-foil-sheen" aria-hidden="true"></span>
      </button>
    </main>

    <!-- Invisible Tactile Hotspots Over Real Photographed Lamp, Whisky Glass & Casino Chips -->
    <button type="button" class="room-hotspot hs-lamp" id="hsLamp" aria-label="切换桌面台灯光影">
      <span class="hotspot-tip">{ICO_LAMP_ON}点击台灯切换光影</span>
    </button>
    <button type="button" class="room-hotspot hs-whisky" id="hsWhisky" aria-label="轻触巴卡拉威士忌杯">
      <span class="hotspot-tip">{ICO_GLASS}轻碰威士忌冰块</span>
    </button>
    <button type="button" class="room-hotspot hs-chips" id="hsChips" aria-label="轻拨筹码与象牙骰">
      <span class="hotspot-tip">{ICO_CHIP}拨动筹码 · 抽一句牌桌心理学</span>
    </button>
  </div>
</div>

<div class="cinema-vignette" aria-hidden="true"></div>

<!-- Top Controls (1.25px Champagne-Gold Monochrome SVG Icons + Live Tokyo JST Clock) -->
<nav class="topbar" aria-label="书房控制台">
  <a class="brand" href="index.html">
    <strong>PRIVATE ARCHIVE</strong>
    <span class="brand-sep">/</span>
    <span>{author_esc} {handle_esc}</span>
  </a>

  <div class="controls-center">
    <div class="pill-group" role="group" aria-label="切换书房空间">
      <button type="button" class="ctrl-btn" data-set-scene="ginza">{ICO_SALON}<span>银座</span></button>
      <button type="button" class="ctrl-btn active" data-set-scene="tokyo">{ICO_RAIN}<span>东京雨夜</span></button>
    </div>
    <div class="pill-group" role="group" aria-label="切换书房光影">
      <button type="button" class="ctrl-btn active" data-set-light="on">{ICO_LAMP_ON}<span>暖灯</span></button>
      <button type="button" class="ctrl-btn" data-set-light="off">{ICO_MOON}<span>微光</span></button>
    </div>
    <div class="pill-group">
      <button type="button" class="ctrl-btn icon-only" id="audioToggle" title="开启或静音冬夜雨声与实体交互音效" aria-label="开关书房环境音">{ICO_MUTE}</button>
    </div>
  </div>

  <div class="topbar-right">
    <span class="jst-clock" id="jstClock">TOKYO --:-- JST · WINTER RAIN</span>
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
  <a class="shelf-action" id="shelfAction" href="index.html" rel="noopener noreferrer">翻开阅读</a>
  <div class="hint-pill">点击台灯切光 · 悬停微倾抽书 · 点击《百亿深渊》立体翻页入书</div>
</footer>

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
      <img src="./assets/study/book01_tokeru_real.webp" alt="">
    </div>
  </div>
</div>
<div class="page-veil" id="pageVeil" aria-hidden="true"></div>

<script src="rain-glass.js"></script>
<script>
(function () {{
  "use strict";

  var BOOKS_META = {meta_json};
  var X_URL = {json.dumps(author_x_url)};
  var X_HANDLE = {json.dumps(author_x_handle)};
  var SVG_MUTE = {json.dumps(ICO_MUTE)};
  var SVG_SOUND = {json.dumps(ICO_SOUND)};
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
  var jstClock = document.getElementById("jstClock");
  var toastTimer = null;

  var isFinePointer = window.matchMedia ? window.matchMedia("(pointer: fine)").matches : true;
  var prefersReduced = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)").matches : false;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const isMobileView = () => window.innerWidth <= 960 || matchMedia("(pointer: coarse)").matches;
  const rainHost = document.getElementById("rainGlCanvas");
  const rain = window.StudyRain?.makeSurface(rainHost, false);
  const plates = {{
    tokyo: {{ on: "bgTokyoWarm", off: "bgTokyoNeon" }},
    ginza: {{ on: "bgGinzaWarm", off: "bgGinzaDim" }}
  }};
  let stamp = 0;
  let tall = false;
  let activeImage;
  let activePath = "";
  const roomArt = document.querySelector(".room-art");
  const unavailable = new Set();
  // Keep the covers usable even if the backdrop takes several seconds to load.
  const revealTimer = setTimeout(() => body.classList.add("is-developed"), 650);

  try {{
    const theme = localStorage.getItem("mag-theme");
    if (theme !== "light" && theme !== "sepia") body.dataset.paperVeil = "dark";
    const scene = localStorage.getItem("dr-study-scene");
    const light = localStorage.getItem("dr-study-light");
    if (scene === "ginza" || scene === "tokyo") body.dataset.scene = scene;
    if (light === "on" || light === "off") body.dataset.light = light;
  }} catch (_) {{}}

  function hydrateActiveRoom() {{
    const scene = body.dataset.scene;
    const plate = document.getElementById(plates[scene][body.dataset.light]);
    const portrait = tall && !unavailable.has(plate.id);
    const path = plate.dataset.src.replace(".jpg", portrait ? "_tall.webp" : ".jpg");
    const key = ++stamp;
    if (scene !== "tokyo") rain?.configure(null);
    if (activeImage === plate && activePath === path) {{
      if (scene === "tokyo") rain?.configure(plate, portrait);
      return;
    }}

    // Keep the old frame and water in their original aspect ratio until the
    // replacement has decoded. A stale response must never win a fast refold.
    function show(photo) {{
      if (key !== stamp) return;
      const format = portrait ? "tall" : "wide";
      const fade = activeImage && activeImage !== plate &&
        roomArt.dataset.plate === format && !prefersReduced;
      roomArt.querySelectorAll(".scene-bg").forEach(img => {{
        img.getAnimations?.().forEach(animation => animation.cancel());
        img.classList.remove("is-shown", "is-under");
      }});
      if (photo !== plate) {{
        photo.id = plate.id;
        photo.className = plate.className;
        photo.dataset.src = plate.dataset.src;
        photo.alt = "";
        plate.replaceWith(photo);
      }}
      roomArt.dataset.plate = format;
      photo.classList.add("is-shown");
      if (fade && photo.animate) {{
        const previous = activeImage;
        previous.classList.add("is-under");
        const mix = photo.animate([{{opacity:0}},{{opacity:1}}], {{
          duration:720, easing:"cubic-bezier(.22,1,.36,1)"
        }});
        mix.onfinish = () => previous.classList.remove("is-under");
      }}
      activeImage = photo;
      activePath = path;
      clearTimeout(revealTimer);
      body.classList.add("is-developed");
      if (scene === "tokyo") rain?.configure(photo, portrait);
    }}
    if (plate.getAttribute("src") === path && plate.complete && plate.naturalWidth) {{
      show(plate);
      return;
    }}
    const preload = new Image();
    preload.fetchPriority = "high";
    preload.src = path;
    preload.decode().then(() => show(preload), () => {{
      if (key !== stamp) return;
      if (portrait) {{
        unavailable.add(plate.id);
        hydrateActiveRoom();
      }}
    }});
  }}

  function resizeStageWorld() {{
    tall = matchMedia("(max-aspect-ratio:8/5)").matches;
    body.dataset.format = tall ? "tall" : "wide";
    if (!activeImage) roomArt.dataset.plate = body.dataset.format;
    stageWorld.style.transform = "";
    hydrateActiveRoom();
  }}
  let resizePending = false;
  window.addEventListener("resize", () => {{
    if (resizePending) return;
    resizePending = true;
    requestAnimationFrame(() => {{ resizePending = false; resizeStageWorld(); chooseBook(picked); }});
  }}, {{ passive: true }});
  resizeStageWorld();

  // Tokyo time. The weather is a scene, not a live temperature reading.
  function updateJstClock() {{
    if (!jstClock) return;
    var now = new Date();
    var utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
    var jst = new Date(utcMs + 9 * 3600000);
    var hh = String(jst.getHours()).padStart(2, "0");
    var mm = String(jst.getMinutes()).padStart(2, "0");
    var isTokyo = body.getAttribute("data-scene") === "tokyo";
    jstClock.textContent = isTokyo
      ? ("TOKYO " + hh + ":" + mm + " JST · WINTER RAIN")
      : ("GINZA " + hh + ":" + mm + " JST · PRIVATE SALON");
  }}
  updateJstClock();
  setInterval(updateJstClock, 15000);

  function syncButtons() {{
    var sc = body.getAttribute("data-scene");
    var lt = body.getAttribute("data-light");
    document.querySelectorAll("[data-set-scene]").forEach(function (b) {{
      b.classList.toggle("active", b.getAttribute("data-set-scene") === sc);
      b.setAttribute("aria-pressed", b.getAttribute("data-set-scene") === sc);
    }});
    document.querySelectorAll("[data-set-light]").forEach(function (b) {{
      b.classList.toggle("active", b.getAttribute("data-set-light") === lt);
      b.setAttribute("aria-pressed", b.getAttribute("data-set-light") === lt);
    }});
    updateJstClock();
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

  // ---------- PURE WEB AUDIO FOLEY ENGINE ----------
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
      lp.type = "lowpass"; lp.frequency.value = 1120;
      var hp = ctx.createBiquadFilter();
      hp.type = "highpass"; hp.frequency.value = 180;
      rainGain = ctx.createGain();
      rainGain.gain.value = 0;
      src.connect(lp); lp.connect(hp); hp.connect(rainGain); rainGain.connect(ctx.destination);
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
      audioBtn.innerHTML = audioEnabled ? SVG_SOUND : SVG_MUTE;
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
    hydrateActiveRoom();
    syncButtons();
    updateRainAudio();
  }}
  function setLight(lt) {{
    body.setAttribute("data-light", lt);
    try {{ localStorage.setItem("dr-study-light", lt); }} catch (e) {{}}
    hydrateActiveRoom();
    syncButtons();
    playFoley("lamp");
  }}

  document.querySelectorAll("[data-set-scene]").forEach(function (btn) {{
    btn.addEventListener("click", function () {{ setScene(btn.getAttribute("data-set-scene")); }});
  }});
  document.querySelectorAll("[data-set-light]").forEach(function (btn) {{
    btn.addEventListener("click", function () {{ setLight(btn.getAttribute("data-set-light")); }});
  }});

  var hsLamp = document.getElementById("hsLamp");
  if (hsLamp) {{
    hsLamp.addEventListener("click", function () {{
      var nxt = body.getAttribute("data-light") === "on" ? "off" : "on";
      setLight(nxt);
      var msg = body.getAttribute("data-scene") === "tokyo"
        ? (nxt === "off" ? "已关台灯 · 切入东京冬夜纯霓虹雨景" : "已开台灯 · 暖金桌面光影")
        : (nxt === "off" ? "已熄顶灯 · 切入深夜黄铜台灯微光" : "已开画廊顶灯 · 银座全光影");
      showToast(msg, 2200);
    }});
  }}

  var hsWhisky = document.getElementById("hsWhisky");
  var causticPulse = document.getElementById("causticPulse");
  if (hsWhisky) {{
    hsWhisky.addEventListener("click", function () {{
      playFoley("whisky");
      if (causticPulse) {{
        causticPulse.classList.add("is-clink");
        setTimeout(function () {{ causticPulse.classList.remove("is-clink"); }}, 520);
      }}
      showToast("山崎 18 年单一麦芽 · 牌桌之外，保持清醒", 2400);
    }});
  }}

  var hsChips = document.getElementById("hsChips");
  if (hsChips) {{
    hsChips.addEventListener("click", function () {{
      playFoley("chip");
      var q = QUOTES[quoteIdx % QUOTES.length];
      quoteIdx += 1;
      showToast("「" + q + "」", 4400);
    }});
  }}

  // ---------- 3D PHYSICAL BOOK-OPENING CHOREOGRAPHY INTO INDEX.HTML ----------
  var isOpening = false;
  function launchBookOpen(href) {{
    if (isOpening) return;
    isOpening = true;
    playFoley("page");
    try {{ sessionStorage.setItem("dr-from-book-open", "1"); }} catch (e) {{}}
    if (!prefersReduced) openLeanTarget = 1.055;
    var theater = document.getElementById("bookOpenTheater");
    var veil = document.getElementById("pageVeil");
    if (!theater || prefersReduced) {{
      window.location.href = href;
      return;
    }}
    theater.classList.add("is-active");
    setTimeout(function () {{ theater.classList.add("is-swing"); }}, 130);
    setTimeout(function () {{ theater.classList.add("is-enter"); }}, 440);
    setTimeout(function () {{ if (veil) veil.classList.add("is-show"); }}, 560);
    setTimeout(function () {{ window.location.href = href; }}, 800);
  }}

  // ---------- BOOK HOVER PLAQUE + SPRING-DAMPED 3D TILT (DESKTOP FINE POINTER ONLY!) ----------
  var bookSlots = Array.prototype.slice.call(document.querySelectorAll(".book-slot"));
  bookSlots.forEach(function (slot) {{
    var idx = Number(slot.getAttribute("data-idx") || 0);
    var meta = BOOKS_META[idx] || BOOKS_META[0];
    var isHero = slot.classList.contains("hero-book");

    function updatePlaque() {{
      if (window.innerWidth / window.innerHeight <= 1.2) {{ chooseBook(idx); return; }}
      if (capNo) capNo.textContent = meta.no;
      if (capTitle) capTitle.textContent = meta.title;
      if (capMeta) capMeta.textContent = meta.meta;
    }}

    slot.addEventListener("mouseenter", updatePlaque);
    slot.addEventListener("focus", updatePlaque);

    if (isFinePointer && !prefersReduced) {{
      slot.addEventListener("mousemove", function (e) {{
        if (isMobileView()) return;
        var r = slot.getBoundingClientRect();
        if (!r.width || !r.height) return;
        var ux = (e.clientX - r.left) / r.width;
        var uy = (e.clientY - r.top) / r.height;
        var ry = (ux - 0.5) * (isHero ? 11.5 : 8.5);
        var rx = (0.5 - uy) * (isHero ? 6.0 : 4.5);
        var lift = isHero ? -15 : -10;
        var sc = isHero ? 1.036 : 1.024;
        slot.classList.add("is-tilting");
        slot.style.transform = "translate3d(0," + lift + "px,22px) rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg) scale(" + sc + ")";
        slot.style.setProperty("--sheen-x", (ux * 100).toFixed(1) + "%");
        slot.style.setProperty("--sheen-y", (uy * 100).toFixed(1) + "%");
      }}, {{ passive: true }});

      slot.addEventListener("mouseleave", function () {{
        slot.classList.remove("is-tilting");
        slot.style.transform = "";
      }});
    }}

    slot.addEventListener("click", function () {{
      chooseBook(idx);
      if (meta.live && meta.href) {{
        launchBookOpen(meta.href);
      }} else {{
        playFoley("seal");
        slot.classList.remove("is-recoil");
        void slot.offsetWidth;
        slot.classList.add("is-recoil");
        showToast(
          meta.no + " 火漆封存中 · 关注 <a href='" + X_URL + "' target='_blank' rel='noopener noreferrer'>𝕏 " + X_HANDLE + "</a> 第一时间启封",
          3600
        );
      }}
    }});
  }});

  // A fold keeps the same four books, selected volume and working controls.
  const action = document.getElementById("shelfAction");
  let picked = 0;
  function chooseBook(index) {{
    picked = (index + bookSlots.length) % bookSlots.length;
    const meta = BOOKS_META[picked];
    bookSlots.forEach((book, i) => book.classList.toggle("is-picked", i === picked && picked > 0));
    capNo.textContent = meta.no;
    capTitle.textContent = meta.title.split("（")[0];
    capMeta.textContent = meta.live ? meta.meta.split(" · 点击")[0] : "火漆封存中";
    action.textContent = meta.live ? "翻开阅读" : "关注新书";
    action.href = meta.live ? meta.href : X_URL;
    action.target = meta.live ? "_self" : "_blank";
  }}
  chooseBook(0);
  action.addEventListener("click", event => {{
    if (!BOOKS_META[picked].live) return;
    event.preventDefault();
    launchBookOpen(BOOKS_META[picked].href);
  }});
  let dragStart;
  const shelf = document.querySelector(".books-stage");
  shelf.addEventListener("touchstart", event => {{
    dragStart = event.touches.length === 1 ? event.touches[0] : null;
  }}, {{ passive:true }});
  shelf.addEventListener("touchend", event => {{
    if (!dragStart) return;
    const dx = event.changedTouches[0].clientX - dragStart.clientX;
    const dy = event.changedTouches[0].clientY - dragStart.clientY;
    if (Math.abs(dx) > 32 && Math.abs(dx) > Math.abs(dy) * 1.3) {{
      event.preventDefault();
      chooseBook(picked + (dx < 0 ? 1 : -1));
    }}
    dragStart = null;
  }}, {{ passive:false }});
  window.addEventListener("pageshow", function (event) {{
    if (!event.persisted) return;
    isOpening = false;
    openLean = openLeanTarget = 1;
    document.getElementById("bookOpenTheater").classList.remove("is-active", "is-swing", "is-enter");
    document.getElementById("pageVeil").classList.remove("is-show");
    resizeStageWorld();
  }});

  // ---------- DESKTOP-ONLY 2.5D PARALLAX ----------
  var targetPx = 0, targetPy = 0, curPx = 0, curPy = 0;
  var openLean = 1, openLeanTarget = 1;
  if (isFinePointer && !prefersReduced) {{
    window.addEventListener("mousemove", function (e) {{
      if (isMobileView()) return;
      targetPx = (e.clientX / window.innerWidth) - 0.5;
      targetPy = (e.clientY / window.innerHeight) - 0.5;
    }}, {{ passive: true }});
  }}

  var dustCanvas = document.getElementById("dustCanvas");
  var stormFlash = document.getElementById("stormFlash");
  var dCtx = dustCanvas ? dustCanvas.getContext("2d") : null;
  var dustMotes = [];
  for (var k = 0; k < 18; k++) {{
    dustMotes.push({{
      x: 110 + Math.random() * 360,
      y: 360 + Math.random() * 280,
      r: 0.55 + Math.random() * 0.85,
      vx: (Math.random() - 0.5) * 0.12,
      vy: -0.05 - Math.random() * 0.10,
      a: 0.10 + Math.random() * 0.13,
      phase: Math.random() * Math.PI * 2
    }});
  }}

  var nextStormAt = performance.now() + 20000 + Math.random() * 14000;
  var lastFrameMs = 0;
  var effectFrame = 0;
  function scheduleEffects() {{
    if (effectFrame) cancelAnimationFrame(effectFrame);
    effectFrame = 0;
    if (document.hidden || isMobileView() || prefersReduced || navigator.connection?.saveData) {{
      dCtx?.clearRect(0,0,1440,810);
      return;
    }}
    effectFrame = requestAnimationFrame(tick);
  }}
  document.addEventListener("visibilitychange", scheduleEffects);
  window.addEventListener("resize", scheduleEffects, {{passive:true}});
  navigator.connection?.addEventListener?.("change", scheduleEffects);
  reduceMotion.addEventListener?.("change", function () {{
    prefersReduced = reduceMotion.matches;
    scheduleEffects();
  }});
  function tick(now) {{
    effectFrame = requestAnimationFrame(tick);
    if ((now - lastFrameMs) < 16) return;


    // Smooth 2.5D desktop parallax (disabled on touch mobile!)
    if (isFinePointer && !prefersReduced && stageWorld) {{
      curPx += (targetPx - curPx) * 0.05;
      curPy += (targetPy - curPy) * 0.05;
      openLean += (openLeanTarget - openLean) * 0.07;
      var tx = (-curPx * 13).toFixed(2);
      var ty = (-curPy * 7).toFixed(2);
      var zoom = (1.016 * openLean).toFixed(4);
      stageWorld.style.transform = "translate(calc(-50% + " + tx + "px), calc(-50% + " + ty + "px)) scale(" + zoom + ")";
    }}

    var sc = body.getAttribute("data-scene");
    if (sc === "tokyo" && !prefersReduced) {{
      // Ultra-subtle distant winter storm flash (~every 22-36s)
      if (stormFlash && now > nextStormAt) {{
        nextStormAt = now + 22000 + Math.random() * 14000;
        stormFlash.classList.add("is-flash");
        setTimeout(function () {{ stormFlash.classList.remove("is-flash"); }}, 140);
        setTimeout(function () {{
          stormFlash.classList.add("is-flash");
          setTimeout(function () {{ stormFlash.classList.remove("is-flash"); }}, 90);
        }}, 230);
      }}
    }}

    if (now - lastFrameMs < 40) return;
    lastFrameMs = now;
    if ((sc === "ginza" || (sc === "tokyo" && body.getAttribute("data-light") === "on")) && !prefersReduced && dCtx) {{
      dCtx.clearRect(0, 0, 1440, 810);
      var lt = body.getAttribute("data-light");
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
  }}
  scheduleEffects();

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
        if (pv > 0) parts.push(pv.toLocaleString() + " 次到访");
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
