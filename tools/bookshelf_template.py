#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Standalone Architectural Sanctuary Bookshelf HTML generator (WebGL GLSL Rain-on-Glass Refraction, Dual Rooms x Dual Pixel-Locked Lighting, 1.25px SVG Luxury UI, Spring 3D Book Tilt, 3D Book-Opening Choreography, Mobile Performance Governance)."""

from __future__ import annotations
import html
import json
from pathlib import Path


# 1.25px Architectural Monochrome SVG Icons (Zero cartoon OS emojis in luxury UI!)
ICO_SALON = '<svg class="ui-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7.5C3 4.8 5.2 3 8 3s5 1.8 5 4.5H3Z"/><path d="M8 7.5V13"/><path d="M5.2 13h5.6"/></svg>'
ICO_RAIN = '<svg class="ui-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2.2C8 2.2 4.2 6.8 4.2 9.5a3.8 3.8 0 0 0 7.6 0C11.8 6.8 8 2.2 8 2.2Z"/><path d="M6.4 10.2a1.7 1.7 0 0 0 1.4 1.3"/></svg>'
ICO_CLUB = '<svg class="ui-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="5.5"/><path d="M8 4.8V8l2.2 1.4"/></svg>'
ICO_SNOW = '<svg class="ui-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2.2v11.6M3.2 5.2l9.6 5.6M12.8 5.2l-9.6 5.6"/></svg>'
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
    case_file = Path(__file__).with_name("case-file.html").read_text(encoding="utf-8")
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
                "scene": "tokyo",
                "title": "百亿深渊：大王制纸第三代掌门人井川意高如何把 106.8 亿日元融化在牌桌上",
                "meta": f"{episode_count or 24} 集 · {chars_wan} 万字 · {sandbox_count or 12} 互动实验 · 点击翻开阅读",
                "live": True,
                "href": "bookshelf.html",
                "cover": "./assets/study/book01_tokeru_real.webp",
                "flyTitle": "百亿深渊",
                "flySub": "大王制纸第三代掌门人井川意高如何把 106.8 亿日元融化在牌桌上",
            },
            {
                "id": "book02",
                "no": "PLATE 02",
                "scene": "locker",
                "title": "本垒失守：大谷翔平如何被最信任的贴身翻译从私人账户掏空 1,697 万美元",
                "meta": "8 章 · 3.7 万字 · 3 组大脑解剖课件 · 13 页联邦法庭原页 · 点击翻开阅读",
                "live": True,
                "href": "mizuhara/index.html",
                "cover": "./assets/study/book02_homeplate_real.webp",
                "flyTitle": "本垒失守",
                "flySub": "大谷翔平如何被最信任的贴身翻译从私人账户掏空 1,697 万美元",
            },
            {
                "id": "book03",
                "no": "ARCHIVE 03",
                "scene": "mayfair",
                "title": "未启封档案 · NO. 03（伦敦 1995 · 英伦墨绿亚麻火漆精装）",
                "meta": "伦敦梅费尔 · 火漆封存中 · 关注 " + author_x_handle + " 追更新册",
                "live": False,
                "href": "",
            },
            {
                "id": "book04",
                "no": "ARCHIVE 04",
                "scene": "manhattan",
                "title": "未启封档案 · NO. 04（华尔街 2021 · 典藏酒褐小牛皮火漆精装）",
                "meta": "曼哈顿雪夜 · 火漆封存中 · 关注 " + author_x_handle + " 追更新册",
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
<link rel="icon" href="shelf-icon.svg" type="image/svg+xml">
<meta name="description" content="《天价赌局》系列私人书房：第一册《百亿深渊》与第二册《本垒失守》全本免费在线精读，含成瘾神经科学大脑解剖交互课件与公开司法档案。">
<meta property="og:type" content="website">
<meta property="og:title" content="{title_esc}">
<meta property="og:description" content="第一册《百亿深渊》与第二册《本垒失守》已启封：真实豪赌崩盘档案 × 大脑解剖交互课件。出品：{author_esc} {handle_esc}">
<meta property="og:url" content="https://goupenguin.github.io/deepread-studio/">
<meta property="og:image" content="https://goupenguin.github.io/deepread-studio/assets/book_cover_homeplate.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:creator" content="{handle_esc}">
<meta name="twitter:title" content="{title_esc}">
<meta name="twitter:description" content="第一册《百亿深渊》× 第二册《本垒失守》：真实崩盘档案与成瘾神经科学深度解剖。">
<meta name="twitter:image" content="https://goupenguin.github.io/deepread-studio/assets/book_cover_homeplate.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="manifest" href="shelf.webmanifest">
<link rel="apple-touch-icon" href="shelf-192.png">
<link rel="stylesheet" media="print" onload="this.media='all'" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Newsreader:ital,opsz,wght@0,6..72,400..600;1,6..72,400&family=Noto+Serif+SC:wght@500;600;700;900&display=swap">
<link rel="prefetch" href="bookshelf.html">
<link rel="prefetch" href="mizuhara/index.html">
<link rel="prefetch" href="style.css">
<link rel="preload" as="image" href="./assets/study/book01_tokeru_real.webp" fetchpriority="high">
<link rel="preload" as="image" href="./assets/study/book02_homeplate_real.webp" fetchpriority="high">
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

  /* Rain renderer clips this glow to the active window panes. */
  .storm-flash {{
    position: absolute;
    inset: 0;
    height: 62%;
    background: radial-gradient(ellipse 75% 85% at 52% 24%, rgba(188, 220, 255, 0.44), rgba(136, 181, 236, 0.14) 55%, transparent 100%);
    opacity: 0;
    pointer-events: none;
    z-index: 4;
    mix-blend-mode: screen;
  }}

  /* Subtle Tokyo Tower red aviation beacon pulse */
  .tower-beacon {{
    position: absolute;
    left: 63.8%;
    top: 1.92%;
    width: .76%;
    aspect-ratio: 1;
    transform: translate(-50%, -50%);
    border-radius: 50%;
    background: radial-gradient(circle, rgba(255, 97, 67, 0.92), rgba(255, 73, 45, 0.24) 37%, transparent 70%);
    z-index: 5;
    pointer-events: none;
    opacity: 0;
  }}
  body[data-scene="tokyo"] .tower-beacon {{ animation: beaconPulse 3.8s ease-in-out infinite; }}
  @keyframes beaconPulse {{
    0%, 100% {{ opacity:.12; }}
    50% {{ opacity:.96; }}
  }}

  /* The dust never leaves this small area of the lamp beam. */
  canvas#dustCanvas {{
    position: absolute;
    left: 5.5556%;
    top: 39.5062%;
    width: 27.7778%;
    height: 41.9753%;
    z-index: 6;
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.9s ease;
  }}
  body[data-scene="ginza"] canvas#dustCanvas,
  body[data-light="on"] canvas#dustCanvas {{ opacity: 1; }}

  /* Warm Tungsten Lamp Ignition Bloom on Scene Entry */
  .lamp-ignition-bloom {{
    position: absolute;
    left: 2%;
    top: 24%;
    width: 34%;
    height: 62%;
    z-index: 17;
    pointer-events: none;
    border-radius: 50%;
    background: radial-gradient(ellipse at 36% 44%, rgba(255, 214, 136, 0.56) 0%, rgba(246, 172, 74, 0.20) 42%, transparent 74%);
    mix-blend-mode: screen;
    opacity: 0;
  }}
  body[data-scene="mayfair"] .lamp-ignition-bloom {{
    background: radial-gradient(ellipse at 36% 48%, rgba(255, 216, 132, 0.52) 0%, rgba(164, 214, 152, 0.14) 46%, transparent 74%);
  }}
  .lamp-ignition-bloom.is-igniting {{
    animation: lampFilamentBloom 0.56s cubic-bezier(0.22, 1, 0.36, 1);
  }}
  @keyframes lampFilamentBloom {{
    0% {{ opacity: 0; transform: scale(0.86); }}
    28% {{ opacity: 0.72; transform: scale(1.05); }}
    100% {{ opacity: 0; transform: scale(1.12); }}
  }}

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
    background: radial-gradient(ellipse at center, rgba(255, 206, 108, 0.48) 0%, rgba(245, 162, 52, 0.18) 48%, transparent 75%);
    mix-blend-mode: screen;
    opacity: 0.18;
    transition: opacity 0.45s ease, transform 0.6s ease;
    animation: causticBreathe 5.4s ease-in-out infinite;
  }}
  body[data-scene="tokyo"] .caustic-pulse,
  body[data-scene="manhattan"] .caustic-pulse {{ left: 74.5%; top: 62%; }}
  .caustic-pulse.is-clink {{
    opacity: 0.88 !important;
    transform: scale(1.18);
  }}
  @keyframes causticBreathe {{
    0%, 100% {{ opacity: 0.14; transform: scale(0.98); }}
    50% {{ opacity: 0.32; transform: scale(1.04); }}
  }}

  /* ---------- SUBTLE DIEGETIC INTERACTIVE SHIMMER ON CLICKABLE PROPS ---------- */
  @keyframes propShimmer {{
    0%, 100% {{ opacity: 0.22; transform: scale(0.97); }}
    44% {{ opacity: 0.72; transform: scale(1.04); }}
    68% {{ opacity: 0.28; transform: scale(0.99); }}
  }}
  @keyframes bookFoilWave {{
    0%, 100% {{ opacity: 0.34; background-position: 0% 0%, -135% 0%; }}
    46% {{ opacity: 0.88; background-position: 0% 0%, 185% 0%; }}
    70% {{ opacity: 0.40; background-position: 0% 0%, 185% 0%; }}
  }}

  /* ---------- INVISIBLE TACTILE HOTSPOTS OVER REAL PHOTOGRAPHED OBJECTS ---------- */
  .room-hotspot {{
    position: absolute;
    z-index: 18;
    background: transparent;
    border: none;
    cursor: pointer;
    border-radius: 14px;
    overflow: visible;
  }}
  .room-hotspot::after {{
    content: "";
    position: absolute;
    pointer-events: none;
    mix-blend-mode: screen;
    transition: opacity 0.24s ease, transform 0.24s ease;
  }}
  .hs-lamp::after {{
    left: 20%;
    top: 20%;
    width: 58%;
    height: 44%;
    border-radius: 50%;
    filter: blur(4px);
    background: radial-gradient(ellipse at 50% 42%, rgba(255, 236, 178, 0.62) 0%, rgba(246, 190, 98, 0.22) 42%, transparent 70%);
    animation: propShimmer 5.2s ease-in-out -0.2s infinite;
  }}
  body[data-light="off"] .hs-lamp::after {{
    background: radial-gradient(ellipse at 48% 44%, rgba(212, 232, 255, 0.58) 0%, rgba(154, 196, 242, 0.20) 42%, transparent 70%);
  }}
  .hs-whisky::after {{
    left: 14%;
    top: 16%;
    width: 72%;
    height: 64%;
    border-radius: 44%;
    filter: blur(3px);
    background: radial-gradient(ellipse at 48% 36%, rgba(255, 240, 196, 0.68) 0%, rgba(248, 190, 90, 0.24) 40%, transparent 68%);
    animation: propShimmer 5.2s ease-in-out -2.6s infinite;
  }}
  .hs-chips::after {{
    inset: -72% -52% -10% -12%;
    filter: blur(2.5px);
    background:
      radial-gradient(ellipse 24% 14% at 36% 75%, rgba(255, 244, 208, 0.78) 0%, rgba(246, 196, 108, 0.28) 44%, transparent 72%),
      radial-gradient(ellipse 24% 18% at 74% 33%, rgba(255, 244, 208, 0.72) 0%, rgba(246, 196, 108, 0.26) 44%, transparent 72%);
    animation: propShimmer 5.2s ease-in-out -3.4s infinite;
  }}
  .room-hotspot:hover::after,
  .room-hotspot:focus-visible::after {{
    animation: none;
    opacity: 0.94;
    transform: scale(1.06);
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
  body[data-scene="tokyo"] .hs-lamp,
  body[data-scene="manhattan"] .hs-lamp {{ left: 5.5%; top: 23%; width: 19.5%; height: 54%; }}
  .hs-whisky {{ left: 68%; top: 61%; width: 10%; height: 24%; }}
  body[data-scene="tokyo"] .hs-whisky,
  body[data-scene="manhattan"] .hs-whisky {{ left: 75.5%; top: 61%; width: 9%; height: 22%; }}
  /* The loose chip sits below and to the left of the stack. Keep both
     reachable without intercepting the glass or the adjacent dice. */
  .hs-chips {{ left:76.4%; top:79%; width:5.45%; height:10%; z-index:21; padding:0; }}
  .hs-chips::before {{ content:""; position:absolute; left:42%; top:-70%; width:98%; height:78%; }}
  body[data-scene="tokyo"] .hs-chips,
  body[data-scene="manhattan"] .hs-chips {{ left:81.4%; width:4.95%; }}
  body[data-scene="tokyo"] .hs-chips::before,
  body[data-scene="manhattan"] .hs-chips::before {{ left:56%; width:104%; height:82%; }}

  /* ---------- CURATED BOOKS STAGE (UNIFIED ~11.2 PX/CM PHYSICAL DESK RULER) ---------- */
  .books-stage {{
    pointer-events:none;
    position: absolute;
    left: 20.3%;
    bottom: 14.8%;
    width: 52.8%;
    height: 38.4%;
    z-index: 19;
    display: flex;
    align-items: flex-end;
    justify-content: flex-start;
    gap: 1.55%;
    perspective: 1500px;
    transform-origin: 50% 100%;
  }}
  body[data-scene="ginza"] .books-stage,
  body[data-scene="mayfair"] .books-stage {{
    left: 18.8%;
    width: 49.0%;
    height: 35.6%;
    gap: 1.35%;
  }}
  body[data-scene="locker"] .books-stage {{
    left: 19.8%;
    width: 51.3%;
    height: 38.4%;
    gap: 1.45%;
  }}

  .book-slot {{
    pointer-events:auto;
    position: relative;
    cursor: pointer;
    transform-origin: bottom center;
    /* The jacket, foil and shadow share one plane. The shelf still
       projects the whole volume and the opening hinge in 3D. */
    transform-style: flat;
    background: transparent;
    border: none;
    padding: 0;
    transition: transform 0.42s cubic-bezier(0.22, 1, 0.36, 1);
    will-change: transform;
  }}
  .book-slot.is-tilting {{ transition: transform 0.08s linear; }}
  .book-slot:focus-visible {{ outline: none; }}

  .book-slot.hero-book {{
    width: 24.8%;
    margin-bottom: -3.4%;
    margin-right: 1.2%;
    z-index: 6;
    --uplight-y: 88.5%;
  }}
  .book-slot.hero-book .book-img {{ width: 100%; height: auto; }}

  .book-slot.sealed-book {{
    height: 83.2%;
    width: auto;
    margin-bottom: 1.6%;
    z-index: 4;
    --uplight-y: 98.5%;
  }}
  .book-slot.sealed-book .book-img {{ height: 100%; width: auto; }}

  .book-slot.hero-book:hover,
  .book-slot.hero-book:focus-visible {{ z-index: 12; }}
  .book-slot.sealed-book:hover,
  .book-slot.sealed-book:focus-visible {{ z-index: 10; }}
  /* ---------- ARCHITECTURAL EXHIBITION FOOTLIGHT ROW (8 PAIRED MICRO-UPLIGHTS IN FRONT & BELOW THE BOOKS) ---------- */
  .footlight-haze {{
    position: absolute;
    inset: 0;
    z-index: 1;
    pointer-events: none;
    overflow: visible;
  }}
  .footlight-beam {{
    position: absolute;
    left: var(--fx, 12.4%);
    bottom: -3.2%;
    width: calc(var(--fw, 24%) * 1.28);
    height: 60%;
    transform: translateX(-50%);
    pointer-events: none;
    mix-blend-mode: screen;
    opacity: 0.08;
    filter: blur(10px);
    background:
      radial-gradient(ellipse 64% 76% at 50% 98%, rgba(255, 198, 104, 0.24) 0%, rgba(242, 168, 74, 0.10) 44%, rgba(220, 142, 54, 0.02) 72%, transparent 92%),
      conic-gradient(from -42deg at 50% 104%, transparent 0deg, transparent 10deg, rgba(255, 198, 108, 0.09) 28deg, rgba(255, 214, 136, 0.15) 42deg, rgba(255, 198, 108, 0.09) 56deg, transparent 74deg, transparent 360deg);
    -webkit-mask-image: radial-gradient(ellipse 66% 88% at 50% 98%, #000 0%, rgba(0, 0, 0, 0.58) 44%, transparent 82%);
    mask-image: radial-gradient(ellipse 66% 88% at 50% 98%, #000 0%, rgba(0, 0, 0, 0.58) 44%, transparent 82%);
    transition: opacity 0.68s cubic-bezier(0.22, 1, 0.36, 1), transform 0.45s ease;
  }}
  .footlight-beam[data-beam="1"] {{ --fx: 38.4%; }}
  .footlight-beam[data-beam="2"] {{ --fx: 63.5%; }}
  .footlight-beam[data-beam="3"] {{ --fx: 86.5%; }}
  body[data-light="off"] .footlight-beam {{ opacity: 0.84; }}
  body[data-light="off"] .footlight-beam.is-active {{ opacity: 0.96; }}
  body[data-light="off"] .footlight-beam.is-hover {{ opacity: 1; transform: translateX(-50%) scale(1.05, 1.04); }}

  .footlight-rail {{
    position: absolute;
    left: 0;
    right: 0;
    bottom: -3px;
    height: 0;
    z-index: 7;
    pointer-events: none;
    overflow: visible;
  }}
  .footlight-track {{
    position: absolute;
    left: var(--track-l, 0.5%);
    width: var(--track-w, 99%);
    top: 0;
    height: 3.5px;
    transform: translateY(-50%);
    border-radius: 999px;
    background: linear-gradient(180deg, rgba(6, 4, 3, 0.90) 0%, rgba(36, 26, 16, 0.72) 66%, rgba(196, 152, 86, 0.14) 100%);
    box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.96), 0 1px 0 rgba(235, 194, 124, 0.08);
    opacity: 0.62;
    transition: opacity 0.62s ease, box-shadow 0.62s ease;
  }}
  body[data-light="off"] .footlight-track {{
    opacity: 0.94;
    box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.98), 0 1px 4px rgba(246, 188, 96, 0.18), 0 -1px 7px rgba(246, 190, 98, 0.14);
  }}
  .footlight-pod {{
    position: absolute;
    left: var(--fx, 12.4%);
    width: var(--fw, 24%);
    top: 0;
    height: 0;
    transform: translateX(-50%);
    pointer-events: none;
  }}
  .footlight-pod[data-pod="1"] {{ --fx: 38.4%; }}
  .footlight-pod[data-pod="2"] {{ --fx: 63.5%; }}
  .footlight-pod[data-pod="3"] {{ --fx: 86.5%; }}
  .footlight-pool {{
    position: absolute;
    left: 50%;
    top: 4px;
    width: 118%;
    height: 34px;
    transform: translate(-50%, -50%);
    border-radius: 50%;
    background:
      radial-gradient(ellipse 36% 68% at 27% 46%, rgba(255, 212, 134, 0.40) 0%, rgba(242, 172, 74, 0.16) 48%, transparent 82%),
      radial-gradient(ellipse 36% 68% at 73% 46%, rgba(255, 212, 134, 0.40) 0%, rgba(242, 172, 74, 0.16) 48%, transparent 82%),
      radial-gradient(ellipse 84% 72% at 50% 44%, rgba(246, 182, 86, 0.22) 0%, rgba(224, 148, 54, 0.06) 56%, transparent 82%);
    filter: blur(7px);
    mix-blend-mode: screen;
    opacity: 0.20;
    transition: opacity 0.65s cubic-bezier(0.22, 1, 0.36, 1), transform 0.42s ease;
  }}
  body[data-light="off"] .footlight-pool {{ opacity: 0.94; }}
  body[data-light="off"] .footlight-pod.is-active .footlight-pool {{ opacity: 1; transform: translate(-50%, -50%) scale(1.05, 1.04); }}
  body[data-light="off"] .footlight-pod.is-hover .footlight-pool {{ opacity: 1; transform: translate(-50%, -50%) scale(1.10, 1.08); }}

  /* Paired miniature recessed architectural museum uplights per book (straddling center bookmark ribbons cleanly!) */
  .footlight-lamp {{
    position: absolute;
    top: 0;
    width: 24%;
    min-width: 14px;
    max-width: 44px;
    height: 6px;
    transform: translate(-50%, -50%);
    border-radius: 999px;
    background: linear-gradient(180deg, #1b130c 0%, #0b0806 52%, #2c2014 100%);
    box-shadow: inset 0 1px 1.5px rgba(0, 0, 0, 0.95), 0 0 0 0.6px rgba(214, 172, 108, 0.28), 0 2px 5px rgba(0, 0, 0, 0.82);
    transition: box-shadow 0.62s ease, transform 0.32s ease;
  }}
  .footlight-lamp.is-left {{ left: 26%; }}
  .footlight-lamp.is-right {{ left: 74%; }}
  body[data-light="off"] .footlight-lamp {{
    box-shadow: inset 0 1px 1.5px rgba(0, 0, 0, 0.98), 0 0 0 0.6px rgba(246, 206, 138, 0.44), 0 2px 7px rgba(0, 0, 0, 0.92);
  }}
  .footlight-emitter {{
    position: absolute;
    left: 10%;
    right: 10%;
    top: 1px;
    height: 2.6px;
    border-radius: 999px;
    background: linear-gradient(90deg, rgba(244, 182, 86, 0.32) 0%, rgba(255, 224, 156, 0.94) 22%, #fff9e8 50%, rgba(255, 224, 156, 0.94) 78%, rgba(244, 182, 86, 0.32) 100%);
    opacity: 0.66;
    box-shadow: 0 0 5px rgba(255, 210, 132, 0.46), 0 -2px 8px rgba(255, 198, 108, 0.24);
    transition: opacity 0.62s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.62s cubic-bezier(0.22, 1, 0.36, 1), transform 0.32s ease;
  }}
  .footlight-pod.is-active .footlight-emitter {{
    opacity: 0.86;
    box-shadow: 0 0 7px rgba(255, 224, 158, 0.68), 0 -3px 11px rgba(255, 200, 110, 0.36);
  }}
  body[data-light="off"] .footlight-emitter {{
    opacity: 1;
    box-shadow: 0 0 4px rgba(255, 250, 230, 1), 0 0 11px rgba(255, 204, 114, 0.88), 0 -5px 18px rgba(255, 190, 92, 0.62);
  }}
  body[data-light="off"] .footlight-pod.is-active .footlight-emitter,
  body[data-light="off"] .footlight-pod.is-hover .footlight-emitter {{
    box-shadow: 0 0 5px #fffcf2, 0 0 15px rgba(255, 214, 132, 0.96), 0 -7px 24px rgba(255, 196, 98, 0.72);
    transform: scaleX(1.06);
  }}
  .footlight-pod[data-unvisited="1"] .footlight-emitter {{
    animation: footlightWhisper 3.8s ease-in-out infinite;
  }}
  @keyframes footlightWhisper {{
    0%, 100% {{ filter: brightness(0.92); }}
    50% {{ filter: brightness(1.22); }}
  }}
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
  body[data-light="off"] .book-cast {{
    left: -8%; right: -8%;
    background: radial-gradient(ellipse at 50% 48%, rgba(2, 4, 10, 0.86) 0%, rgba(2, 4, 10, 0.34) 60%, transparent 100%);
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
    transition: opacity 0.55s ease, transform 0.45s ease, filter 0.55s ease;
  }}
  .book-slot.sealed-book .book-reflection {{ top: calc(100% - 4px); }}
  .book-slot.hero-book .book-reflection {{ top: calc(100% - 8.5%); opacity: 0.15; }}
  body[data-light="off"] .book-reflection {{
    opacity: 0.24;
    filter: blur(2.2px) brightness(0.90) sepia(0.16) saturate(1.12);
  }}
  .book-slot:hover .book-reflection {{ opacity: 0.08; transform: scaleY(-0.34) translateY(-10px); }}

  .book-img {{
    position: relative;
    z-index: 3;
    display: block;
    pointer-events: none;
    transition: filter 0.62s cubic-bezier(0.22, 1, 0.36, 1);
  }}

  /* ALPHA-MASKED DIRECTIONAL BOOK LIGHTING: LAMP-ON KEY vs FOOTLIGHT-ONLY BOTTOM-UP UPLIGHT */
  .book-light-shade,
  .book-light-wash {{
    position: absolute;
    inset: 0;
    pointer-events: none;
    -webkit-mask-image: var(--book-mask);
    mask-image: var(--book-mask);
    -webkit-mask-size: 100% 100%;
    mask-size: 100% 100%;
    -webkit-mask-repeat: no-repeat;
    mask-repeat: no-repeat;
    transition: opacity 0.65s cubic-bezier(0.22, 1, 0.36, 1);
  }}
  .book-light-shade {{
    z-index: 4;
    opacity: 0;
    mix-blend-mode: multiply;
    background:
      linear-gradient(180deg, rgba(16, 26, 48, 0.58) 0%, rgba(22, 34, 58, 0.30) 24%, rgba(30, 42, 66, 0.06) 46%, rgba(255, 255, 255, 0) 62%),
      radial-gradient(ellipse 92% 84% at 50% var(--uplight-y, 96%), #ffffff 0%, #fff8ec 28%, #d0d3df 54%, #647492 78%, #2c3b58 100%);
  }}
  .book-slot.hero-book .book-light-shade {{
    background:
      linear-gradient(180deg, rgba(16, 26, 48, 0.62) 0%, rgba(22, 34, 58, 0.34) 24%, rgba(30, 42, 66, 0.08) 46%, rgba(255, 255, 255, 0) 62%, rgba(255, 255, 255, 0) 88%, rgba(22, 16, 12, 0.42) 93%, rgba(16, 12, 10, 0.55) 100%),
      radial-gradient(ellipse 92% 80% at 50% 87%, #ffffff 0%, #fff8ec 28%, #cacfdf 54%, #5e6e8c 78%, #273652 100%);
  }}
  body[data-scene="mayfair"] .book-light-shade {{
    background:
      linear-gradient(180deg, rgba(12, 28, 30, 0.60) 0%, rgba(18, 36, 38, 0.32) 24%, rgba(24, 42, 44, 0.06) 46%, rgba(255, 255, 255, 0) 62%),
      radial-gradient(ellipse 92% 84% at 50% var(--uplight-y, 96%), #ffffff 0%, #fff8ec 28%, #cbd6d8 54%, #5c767a 78%, #243b40 100%);
  }}
  body[data-scene="mayfair"] .book-slot.hero-book .book-light-shade {{
    background:
      linear-gradient(180deg, rgba(12, 28, 30, 0.62) 0%, rgba(18, 36, 38, 0.34) 24%, rgba(24, 42, 44, 0.08) 46%, rgba(255, 255, 255, 0) 62%, rgba(255, 255, 255, 0) 88%, rgba(20, 16, 12, 0.42) 93%, rgba(14, 12, 10, 0.55) 100%),
      radial-gradient(ellipse 92% 80% at 50% 87%, #ffffff 0%, #fff8ec 28%, #c6d2d4 54%, #567074 78%, #22383c 100%);
  }}
  body[data-light="off"] .book-light-shade {{ opacity: 1; }}
  body[data-light="off"] .book-slot:hover .book-light-shade,
  body[data-light="off"] .book-slot:focus-visible .book-light-shade {{ opacity: 0.62; }}

  /* Soft-light directional warm uplight wash: warms colors & foil while keeping matte black covers crisp and velvety! */
  .book-light-wash {{
    z-index: 5;
    opacity: 0.24;
    mix-blend-mode: soft-light;
    background:
      radial-gradient(ellipse 46% 36% at 28% var(--uplight-y, 96%), rgba(255, 224, 152, 0.48) 0%, transparent 78%),
      radial-gradient(ellipse 46% 36% at 72% var(--uplight-y, 96%), rgba(255, 224, 152, 0.48) 0%, transparent 78%),
      radial-gradient(ellipse 84% 52% at 50% var(--uplight-y, 96%), rgba(255, 208, 126, 0.28) 0%, transparent 80%);
  }}
  body[data-light="off"] .book-light-wash {{
    opacity: 1;
    background:
      radial-gradient(ellipse 48% 36% at 27% var(--uplight-y, 96%), rgba(255, 232, 166, 0.88) 0%, rgba(255, 198, 102, 0.34) 48%, transparent 84%),
      radial-gradient(ellipse 48% 36% at 73% var(--uplight-y, 96%), rgba(255, 232, 166, 0.88) 0%, rgba(255, 198, 102, 0.34) 48%, transparent 84%),
      radial-gradient(ellipse 88% 66% at 50% var(--uplight-y, 96%), rgba(255, 210, 128, 0.52) 0%, rgba(244, 174, 78, 0.16) 52%, transparent 86%),
      linear-gradient(180deg, rgba(164, 208, 255, 0.30) 0%, rgba(128, 178, 244, 0.08) 6%, transparent 14%);
  }}
  body[data-scene="mayfair"][data-light="off"] .book-light-wash {{
    background:
      radial-gradient(ellipse 48% 36% at 27% var(--uplight-y, 96%), rgba(255, 230, 164, 0.88) 0%, rgba(255, 196, 100, 0.34) 48%, transparent 84%),
      radial-gradient(ellipse 48% 36% at 73% var(--uplight-y, 96%), rgba(255, 230, 164, 0.88) 0%, rgba(255, 196, 100, 0.34) 48%, transparent 84%),
      radial-gradient(ellipse 88% 66% at 50% var(--uplight-y, 96%), rgba(255, 208, 124, 0.52) 0%, rgba(242, 172, 76, 0.16) 52%, transparent 86%),
      linear-gradient(180deg, rgba(146, 212, 212, 0.28) 0%, rgba(114, 184, 188, 0.07) 6%, transparent 14%);
  }}
  body[data-scene="tokyo"][data-light="off"] .book-slot[data-idx="3"] .book-light-wash {{
    background:
      radial-gradient(ellipse 48% 36% at 27% var(--uplight-y, 96%), rgba(255, 232, 166, 0.88) 0%, rgba(255, 198, 102, 0.34) 48%, transparent 84%),
      radial-gradient(ellipse 48% 36% at 73% var(--uplight-y, 96%), rgba(255, 232, 166, 0.88) 0%, rgba(255, 198, 102, 0.34) 48%, transparent 84%),
      radial-gradient(ellipse 88% 66% at 50% var(--uplight-y, 96%), rgba(255, 210, 128, 0.52) 0%, rgba(244, 174, 78, 0.16) 52%, transparent 86%),
      linear-gradient(270deg, rgba(255, 152, 76, 0.28) 0%, transparent 18%),
      linear-gradient(180deg, rgba(164, 208, 255, 0.26) 0%, rgba(128, 178, 244, 0.07) 6%, transparent 14%);
  }}
  /* Prevent hanging crimson bookmark ribbons from catching soft-light bleaching */
  .book-slot.hero-book .book-light-wash {{
    clip-path: inset(0 0 11% 0);
  }}

  /* ALPHA-MASKED AUTONOMOUS CLICKABLE BOOK RIM & FOIL WAVE (Desktop + Mobile, Zero Box Bleed!) */
  .book-slot::before {{
    content: "";
    position: absolute;
    inset: 0;
    z-index: 7;
    pointer-events: none;
    -webkit-mask-image: var(--book-mask);
    mask-image: var(--book-mask);
    -webkit-mask-size: 100% 100%;
    mask-size: 100% 100%;
    -webkit-mask-repeat: no-repeat;
    mask-repeat: no-repeat;
    background-image:
      linear-gradient(135deg, rgba(255, 238, 192, 0.28) 0%, rgba(255, 222, 154, 0.09) 26%, transparent 56%),
      linear-gradient(112deg, transparent 24%, rgba(255, 240, 196, 0.36) 47%, rgba(255, 250, 228, 0.58) 50%, rgba(255, 240, 196, 0.26) 53%, transparent 76%);
    background-size: 100% 100%, 230% 100%;
    background-repeat: no-repeat;
    mix-blend-mode: screen;
    opacity: 0.44;
    animation: bookFoilWave 5.4s ease-in-out infinite;
    transition: opacity 0.28s ease;
  }}
  .book-slot[data-idx="0"]::before {{ animation-delay: -4.2s; }}
  .book-slot[data-idx="1"]::before {{ animation-delay: -3.7s; }}
  .book-slot[data-idx="2"]::before {{ animation-delay: -3.2s; }}
  .book-slot[data-idx="3"]::before {{ animation-delay: -2.7s; }}
  body[data-light="off"] .book-slot::before {{
    background-image:
      radial-gradient(ellipse 88% 5% at 50% var(--uplight-y, 98%), rgba(255, 232, 174, 0.38) 0%, rgba(255, 200, 112, 0.14) 55%, transparent 92%),
      linear-gradient(104deg, transparent 26%, rgba(255, 224, 156, 0.16) 48%, rgba(255, 242, 206, 0.28) 50%, rgba(255, 220, 148, 0.12) 53%, transparent 74%);
    opacity: 0.56;
  }}
  body[data-light="off"] .book-slot.hero-book::before {{
    clip-path: inset(0 0 11% 0);
  }}
  .book-slot:hover::before,
  .book-slot:focus-visible::before {{
    opacity: 0.86;
  }}
  .book-slot:hover .book-img,
  .book-slot:focus-visible .book-img {{
    filter: brightness(1.06) contrast(1.04) drop-shadow(0 -1px 13px rgba(250, 216, 148, 0.40)) drop-shadow(10px 10px 16px rgba(2, 4, 8, 0.72)) !important;
  }}
  body[data-light="off"] .book-slot:hover .book-img,
  body[data-light="off"] .book-slot:focus-visible .book-img {{
    filter: brightness(1.12) contrast(1.08) drop-shadow(0 5px 12px rgba(255, 198, 108, 0.32)) drop-shadow(0 14px 24px rgba(1, 3, 8, 0.90)) !important;
  }}

  /* ZERO-ARTIFACT ALPHA-MASKED DYNAMIC LIGHTING & POINTER-TRACKING METALLIC FOIL SWEEP */
  .book-foil-sheen {{
    position: absolute;
    inset: 0;
    z-index: 6;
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
  body[data-light="off"] .book-foil-sheen {{
    background:
      radial-gradient(circle 165px at var(--sheen-x, 50%) var(--sheen-y, 76%), rgba(255, 224, 158, 0.26), transparent 70%),
      linear-gradient(
        12deg,
        rgba(255, 208, 126, 0.20) 0%,
        transparent 38%,
        rgba(255, 232, 180, 0.0) calc(var(--sheen-x, 50%) - 15%),
        rgba(255, 236, 188, 0.20) var(--sheen-x, 50%),
        rgba(255, 232, 180, 0.0) calc(var(--sheen-x, 50%) + 15%),
        rgba(4, 8, 18, 0.34) 100%
      );
  }}

  /* ---------- 4-SCENE x 2-LIGHTING PHYSICAL FILTERS ON BOOKS ---------- */
  body[data-scene="locker"][data-light="on"] .book-img,
  body[data-scene="ginza"][data-light="on"] .book-img {{
    filter: brightness(0.95) contrast(1.05) sepia(0.06) drop-shadow(0 -1px 8px rgba(248, 212, 142, 0.18)) drop-shadow(10px 8px 14px rgba(4, 2, 1, 0.66));
  }}
  body[data-scene="locker"][data-light="on"] .book-slot[data-idx="0"] .book-img,
  body[data-scene="ginza"][data-light="on"] .book-slot[data-idx="0"] .book-img {{
    filter: brightness(1.02) contrast(1.05) sepia(0.04) drop-shadow(-2px -1px 10px rgba(252, 216, 148, 0.26)) drop-shadow(12px 10px 16px rgba(4, 2, 1, 0.68));
  }}
  body[data-scene="locker"][data-light="on"] .book-slot[data-idx="1"] .book-img,
  body[data-scene="ginza"][data-light="on"] .book-slot[data-idx="1"] .book-img {{
    filter: brightness(0.99) contrast(1.05) sepia(0.05) drop-shadow(0 -1px 9px rgba(250, 214, 144, 0.22)) drop-shadow(12px 10px 16px rgba(4, 2, 1, 0.70));
  }}
  body[data-scene="locker"][data-light="on"] .book-slot[data-idx="2"] .book-img {{
    filter: brightness(0.93) contrast(1.06) sepia(0.07) drop-shadow(0 -1px 8px rgba(246, 208, 138, 0.18)) drop-shadow(11px 9px 15px rgba(4, 2, 1, 0.72));
  }}
  body[data-scene="locker"][data-light="on"] .book-slot[data-idx="3"] .book-img {{
    filter: brightness(0.89) contrast(1.07) sepia(0.08) drop-shadow(0 -1px 7px rgba(244, 204, 134, 0.16)) drop-shadow(11px 9px 16px rgba(4, 2, 1, 0.74));
  }}
  body[data-scene="tokyo"][data-light="on"] .book-img {{
    filter: brightness(0.94) contrast(1.05) saturate(0.96) drop-shadow(0 -2px 10px rgba(248, 212, 146, 0.20)) drop-shadow(10px 10px 16px rgba(2, 4, 8, 0.72));
  }}
  body[data-scene="tokyo"][data-light="on"] .hero-book .book-img {{
    filter: brightness(1.01) contrast(1.06) drop-shadow(-2px -2px 11px rgba(255, 216, 152, 0.28)) drop-shadow(12px 12px 18px rgba(2, 4, 8, 0.76));
  }}
  body[data-scene="mayfair"][data-light="on"] .book-img {{
    filter: brightness(0.96) contrast(1.05) sepia(0.06) drop-shadow(0 -1px 9px rgba(248, 214, 144, 0.20)) drop-shadow(11px 9px 15px rgba(3, 5, 3, 0.70));
  }}
  body[data-scene="mayfair"][data-light="on"] .hero-book .book-img {{
    filter: brightness(1.01) contrast(1.06) sepia(0.04) drop-shadow(0 -1px 11px rgba(252, 218, 150, 0.26)) drop-shadow(12px 10px 16px rgba(3, 5, 3, 0.74));
  }}
  body[data-scene="manhattan"][data-light="on"] .book-img {{
    filter: brightness(0.95) contrast(1.05) saturate(0.96) drop-shadow(0 -2px 10px rgba(248, 212, 146, 0.20)) drop-shadow(11px 10px 16px rgba(2, 4, 8, 0.74));
  }}
  body[data-scene="manhattan"][data-light="on"] .hero-book .book-img {{
    filter: brightness(1.01) contrast(1.06) drop-shadow(-2px -2px 11px rgba(255, 214, 148, 0.28)) drop-shadow(12px 12px 18px rgba(2, 4, 8, 0.78));
  }}
  /* Lights-off footlight-only base exposure: crisp clean contrast + tight warm base bounce (zero fuzzy top halo!) */
  body[data-light="off"] .book-img {{
    filter: brightness(1.07) contrast(1.09) saturate(1.02) drop-shadow(0 3px 6px rgba(252, 194, 98, 0.24)) drop-shadow(0 9px 16px rgba(1, 3, 8, 0.88));
  }}
  body[data-light="off"] .hero-book .book-img {{
    filter: brightness(1.05) contrast(1.09) saturate(1.01) drop-shadow(0 3px 6px rgba(252, 196, 102, 0.26)) drop-shadow(0 9px 16px rgba(1, 3, 8, 0.88));
  }}
  body[data-scene="mayfair"][data-light="off"] .book-img {{
    filter: brightness(1.06) contrast(1.09) saturate(0.99) drop-shadow(0 3px 6px rgba(250, 192, 96, 0.24)) drop-shadow(0 9px 16px rgba(1, 5, 6, 0.88));
  }}
  body[data-scene="mayfair"][data-light="off"] .hero-book .book-img {{
    filter: brightness(1.04) contrast(1.09) saturate(0.99) drop-shadow(0 3px 6px rgba(252, 194, 100, 0.26)) drop-shadow(0 9px 16px rgba(1, 5, 6, 0.88));
  }}
  body[data-scene="tokyo"][data-light="off"] .book-slot[data-idx="3"] .book-img {{
    filter: brightness(1.08) contrast(1.09) saturate(1.04) drop-shadow(0 3px 6px rgba(252, 194, 98, 0.24)) drop-shadow(2px -1px 5px rgba(255, 148, 72, 0.18)) drop-shadow(0 9px 16px rgba(1, 3, 8, 0.88));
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

  body:not([data-paper="light"]) .open-book-flyleaf {{
    background:linear-gradient(105deg,#16120f,#30251e 12%,#1c1713);
    color:#eadcc0;
  }}
  body:not([data-paper="light"]) .flyleaf-sub {{ color:#baa485; }}
  /* The desk is always framed in the original 16:9 coordinate system.
     The tall plates add ceiling and floor beyond it, without enlarging the desk. */
  .room-art {{ position:absolute; inset:0; pointer-events:none; }}
  @media (min-aspect-ratio:19/10) {{
    .room-art {{ mask-image:linear-gradient(to right,transparent,black 6%,black 94%,transparent); }}
  }}
  .rain-window, .atmo-window {{ position:absolute; inset:0; z-index:6; pointer-events:none; }}
  .book-slot.hero-book {{ flex-shrink:0; }}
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
  body[data-format="tall"] .books-stage {{ gap:1.5%; }}
  body[data-format="tall"] .book-slot.hero-book {{ width:25.8%; margin-bottom:-3.6%; }}
  body[data-format="tall"] .books-stage .sealed-book {{ height:80%; }}
  @media (max-width:960px), (max-aspect-ratio: 6/5) {{
    .book-slot, .room-hotspot {{ -webkit-tap-highlight-color:transparent; touch-action:manipulation; }}
    .room-hotspot .hotspot-tip, .caustic-pulse {{ display:none; }}
    .study-toast {{ bottom:max(20px,env(safe-area-inset-bottom)); border-radius:12px; }}
    .book-reflection, .book-foil-sheen {{ display:none; }}
    .footlight-beam {{ filter:blur(7px); }}
    .footlight-pool {{ height:20px; filter:blur(5px); }}
    .footlight-rail {{ bottom:-4px; }}
    .footlight-lamp {{ height:4px; min-width:8px; }}
    .footlight-emitter {{ height:1.8px; top:0.8px; }}
    .footlight-track {{ height:2.5px; }}
    .book-cast {{ height:10px; filter:blur(3px); }}
    .book-slot.hero-book .book-cast {{ height:12px; }}
    .book-slot.hero-book .book-ao,.book-slot.sealed-book .book-ao {{ height:6px; filter:blur(1.5px); }}
    .books-stage {{ touch-action:pan-y; pointer-events:auto; }}
  }}
  @media (max-aspect-ratio: 6/5) {{
    .cinema-vignette {{
      background:linear-gradient(to bottom,#08080763,transparent 22%,transparent 69%,#060503b5 100%);
    }}
    body[data-format="tall"] .books-stage {{ left:18.0%; width:53.5%; gap:1.4%; }}
    body[data-scene="ginza"][data-format="tall"] .books-stage,
    body[data-scene="mayfair"][data-format="tall"] .books-stage {{ left:18.0%; width:49.5%; }}
    body[data-scene="locker"][data-format="tall"] .books-stage {{ left:19.0%; width:49.2%; }}
    body[data-format="tall"] .books-stage .hero-book {{ width:25.0%; margin-right:0.4%; }}
    body[data-format="tall"] .books-stage .sealed-book {{ height:auto; width:21.6%; flex:none; }}
    body[data-format="tall"] .sealed-book .book-img {{ width:100%; height:auto; }}
    body[data-format="tall"] .book-slot.is-picked {{ transform:translateY(-4px) scale(1.055); z-index:8; }}
  }}
  @media (max-aspect-ratio: 2/3) {{
    body[data-format="tall"] .books-stage {{ left:14.0%; width:58.5%; }}
    body[data-scene="ginza"][data-format="tall"] .books-stage,
    body[data-scene="mayfair"][data-format="tall"] .books-stage {{ left:14.6%; width:51.8%; }}
    body[data-scene="locker"][data-format="tall"] .books-stage {{ left:18.8%; width:49.4%; }}
    body[data-format="tall"] .books-stage .hero-book {{ width:26.0%; margin-right:0.4%; }}
    body[data-format="tall"] .books-stage .sealed-book {{ width:20.6%; }}
  }}
  @media (max-width:480px) {{
    .ui-ico {{ width:12px; height:12px; }}
  }}
  @media (prefers-reduced-motion:reduce) {{
    *, *::before, *::after {{ animation:none !important; transition:none !important; }}
  }}
  /* ---------- BOOK 2 MIDNIGHT LOCKER ROOM PROPS & SCENE ISOLATION ---------- */
  body[data-scene="locker"] #hsLamp,
  body[data-scene="locker"] #hsWhisky,
  body[data-scene="locker"] #hsChips,
  body[data-scene="locker"] .caustic-pulse,
  body[data-scene="locker"] .desk-play,
  body[data-scene="locker"] .desk-dice,
  body[data-scene="locker"] .desk-whisky,
  body[data-scene="locker"] .desk-chips,
  body[data-scene="locker"] [class*="desk-"],
  body[data-scene="locker"] #deskWheel,
  body[data-scene="locker"] #deskCards,
  body[data-scene="locker"] #hsDice {{
    display: none !important;
    pointer-events: none !important;
  }}
  body:not([data-scene="locker"]) .locker-props,
  body:not([data-scene="locker"]) .locker-intercept {{
    display: none !important;
    pointer-events: none !important;
  }}
  body[data-scene="locker"] .room-art[data-plate="tall"] .scene-bg[class*="bg-ginza"],
  body[data-scene="locker"] .room-art[data-plate="tall"] canvas.detail {{
    top: 0 !important;
  }}
  .locker-props {{ position: absolute; inset: 0; z-index: 18; pointer-events: none; }}
  .locker-hs {{ position: absolute; background: transparent; border: 0; padding: 0; cursor: pointer; pointer-events: auto; -webkit-tap-highlight-color: transparent; overflow: visible; }}
  .locker-hs:focus-visible {{ outline: 1.5px solid rgba(228,194,130,0.72); outline-offset: 4px; border-radius: 8px; }}
  .locker-phone::before {{ content: ""; position: absolute; inset: -28% -10%; }}
  .locker-ball::before {{ content: ""; position: absolute; inset: -44%; border-radius: 50%; }}
  .locker-hs::after {{ content: ""; position: absolute; pointer-events: none; mix-blend-mode: screen; transition: opacity 0.24s ease, transform 0.24s ease; }}
  .locker-lamp::after {{ left: 16%; top: 10%; width: 68%; height: 36%; border-radius: 50%; filter: blur(4px); background: radial-gradient(ellipse at 50% 48%, rgba(255,236,178,0.64) 0%, rgba(246,190,98,0.24) 44%, transparent 72%); animation: propShimmer 5.2s ease-in-out -0.2s infinite; }}
  body[data-light="off"] .locker-lamp::after {{ top: 2%; height: 22%; background: radial-gradient(ellipse at 50% 42%, rgba(196,222,252,0.42) 0%, rgba(142,184,236,0.16) 46%, transparent 72%); }}
  .locker-phone::after {{ inset: 10% 12%; border-radius: 10px; filter: blur(2.5px); background: radial-gradient(ellipse at 50% 48%, rgba(204,232,255,0.72) 0%, rgba(138,194,250,0.26) 44%, transparent 74%); animation: propShimmer 5.2s ease-in-out -2.85s infinite; }}
  .locker-ball::after {{ inset: 2%; border-radius: 50%; filter: blur(2px); background: radial-gradient(circle at 40% 34%, rgba(255,246,218,0.86) 0%, rgba(248,202,122,0.38) 40%, rgba(235,176,92,0.10) 64%, transparent 76%); animation: propShimmer 5.2s ease-in-out -3.95s infinite; }}
  body[data-light="off"] .locker-ball::after {{ background: radial-gradient(circle at 40% 34%, rgba(224,240,255,0.80) 0%, rgba(164,204,248,0.36) 42%, rgba(128,176,232,0.08) 64%, transparent 76%); }}
  .locker-ball.is-tossing::after {{ opacity: 0 !important; }}
  .locker-hs:hover::after, .locker-hs:focus-visible::after {{ animation: none; opacity: 0.96; transform: scale(1.08); }}
  .locker-lamp {{ left: 4.17%; top: 36.77%; width: 15.03%; height: 36.77%; }}
  .locker-phone {{ left: 71.73%; top: 77.78%; width: 8.78%; height: 8.20%; }}
  .locker-ball {{ left: 84.90%; top: 71.69%; width: 4.46%; height: 7.94%; }}
  .locker-props.is-tall .locker-lamp {{ left: 4.17%; top: 47.12%; width: 15.03%; height: 13.79%; }}
  .locker-props.is-tall .locker-phone {{ left: 71.73%; top: 62.50%; width: 8.78%; height: 3.08%; }}
  .locker-props.is-tall .locker-ball {{ left: 84.90%; top: 60.22%; width: 4.46%; height: 2.98%; }}
  .locker-glint {{ position: absolute; left: 68%; top: 28%; width: 9px; height: 9px; border-radius: 50%; background: #f5d18c; box-shadow: 0 0 0 0 rgba(245,209,140,0.7), 0 0 14px rgba(245,209,140,0.9); animation: lockerPulse 2.8s ease-out infinite; transition: opacity 0.45s ease; }}
  body.lamp-discovered .locker-glint {{ opacity: 0; animation: none; }}
  .phone-screen-glow {{ position: absolute; left: 14%; top: 14%; width: 72%; height: 68%; border-radius: 6px; transform: perspective(260px) rotateX(46deg) rotateZ(18deg) skewX(-14deg); background: radial-gradient(ellipse at 52% 48%, rgba(164,212,255,0.56), rgba(102,166,232,0.14) 68%, transparent 100%); opacity: 0; pointer-events: none; mix-blend-mode: screen; }}
  .phone-screen-glow.is-awake {{ animation: phoneWake 1.9s cubic-bezier(0.22,1,0.36,1); }}
  .phone-pulse-dot {{ position: absolute; left: 52%; top: 46%; width: 8px; height: 8px; border-radius: 50%; background: rgba(168,216,255,0.92); box-shadow: 0 0 0 0 rgba(140,200,255,0.65), 0 0 10px rgba(140,200,255,0.9); animation: phoneDotPulse 3.2s ease-out infinite; transition: opacity 0.4s ease; }}
  body.phone-discovered .phone-pulse-dot {{ opacity: 0; animation: none; }}
  @keyframes lockerPulse {{ 0% {{ box-shadow: 0 0 0 0 rgba(245,209,140,0.65), 0 0 14px rgba(245,209,140,0.9); }} 70% {{ box-shadow: 0 0 0 13px rgba(245,209,140,0), 0 0 8px rgba(245,209,140,0.5); }} 100% {{ box-shadow: 0 0 0 0 rgba(245,209,140,0), 0 0 14px rgba(245,209,140,0.9); }} }}
  @keyframes phoneDotPulse {{ 0% {{ box-shadow: 0 0 0 0 rgba(140,200,255,0.65), 0 0 10px rgba(140,200,255,0.9); }} 68% {{ box-shadow: 0 0 0 12px rgba(140,200,255,0), 0 0 6px rgba(140,200,255,0.4); }} 100% {{ box-shadow: 0 0 0 0 rgba(140,200,255,0), 0 0 10px rgba(140,200,255,0.9); }} }}
  @keyframes phoneWake {{ 0% {{ opacity: 0; }} 14% {{ opacity: 0.95; }} 70% {{ opacity: 0.48; }} 100% {{ opacity: 0; }} }}
  .ball-pocket-shadow {{ position: absolute; inset: -8%; border-radius: 50%; background: radial-gradient(circle at 52% 54%, #190d07 0%, #130905 68%, rgba(16,9,5,0.96) 84%, transparent 100%); opacity: 0; pointer-events: none; transition: opacity 0.05s ease; }}
  body[data-light="off"] .ball-pocket-shadow {{ background: radial-gradient(circle at 52% 54%, #090b10 0%, #07080c 64%, rgba(7,9,14,0.95) 80%, transparent 100%); }}
  .ball-pocket-shadow.is-airborne {{ opacity: 1 !important; }}
  .ball-sprite {{ position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; opacity: 0; pointer-events: none; will-change: transform; filter: drop-shadow(0 12px 18px rgba(0,0,0,0.52)); }}
  .ball-sprite.is-airborne {{ opacity: 1; }}
  body[data-light="off"] .ball-sprite {{ filter: brightness(0.62) saturate(0.75) hue-rotate(8deg) drop-shadow(0 12px 18px rgba(0,0,0,0.72)); }}
  .locker-intercept {{ position: absolute; left: 74.5%; bottom: 40%; transform: translate(-50%,10px); z-index: 30; width: min(340px,78vw); padding: 12px 16px; border-radius: 10px; background: rgba(11,15,22,0.86); border: 1px solid rgba(154,200,245,0.28); backdrop-filter: blur(12px); box-shadow: 0 18px 44px rgba(0,0,0,0.56); color: #eaf2fa; opacity: 0; pointer-events: none; transition: opacity 0.28s ease, transform 0.28s cubic-bezier(0.22,1,0.36,1); }}
  @media (max-width: 860px) {{ .locker-intercept {{ left: 50%; bottom: 38%; }} }}
  .locker-intercept.is-show {{ opacity: 1; transform: translate(-50%,0); }}
  .locker-intercept .li-top {{ display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 6px; font: 600 10.5px/1.3 "Inter", ui-monospace, monospace; letter-spacing: 0.08em; }}
  .locker-intercept .li-tag {{ color: #8ec5f8; }}
  .locker-intercept .li-time {{ color: rgba(210,224,238,0.56); font-weight: 400; }}
  .locker-intercept .li-body {{ font: 400 13.5px/1.6 "Noto Serif SC", "Songti SC", serif; color: #f0f5fa; }}

</style>
<link rel="stylesheet" href="desk-play.css?v=tx3e">
<link rel="stylesheet" href="desk-keepsakes.css">
<link rel="stylesheet" href="study-title.css">
<link rel="stylesheet" href="nassau.css">
<link rel="stylesheet" href="passage.css">
<script src="passage.js" defer blocking="render"></script>
<link rel="stylesheet" href="evidence-share.css">
</head>
<body data-scene="tokyo" data-light="on" data-stats-api="{api_esc}">

<div class="viewport">
  <div class="stage-world" id="stageWorld">
    <div class="room-art">
    <img class="scene-bg bg-ginza-warm" id="bgGinzaWarm" data-src="./assets/study/bg_locker_warm.jpg" alt="" decoding="async">
    <img class="scene-bg bg-ginza-dim"  id="bgGinzaDim"  data-src="./assets/study/bg_locker_dim.jpg"  alt="" decoding="async">
    <img class="scene-bg bg-tokyo-warm" id="bgTokyoWarm" data-src="./assets/study/bg_tokyo_warm.jpg" alt="" fetchpriority="high" decoding="async">
    <img class="scene-bg bg-tokyo-neon" id="bgTokyoNeon" data-src="./assets/study/bg_tokyo_neon.jpg" alt="" decoding="async">
    <img class="scene-bg bg-mayfair-warm" id="bgMayfairWarm" data-src="./assets/study/bg_mayfair_warm.jpg" alt="" decoding="async">
    <img class="scene-bg bg-mayfair-dim"  id="bgMayfairDim"  data-src="./assets/study/bg_mayfair_dim.jpg"  alt="" decoding="async">
    <img class="scene-bg bg-manhattan-warm" id="bgManhattanWarm" data-src="./assets/study/bg_manhattan_warm.jpg" alt="" decoding="async">
    <img class="scene-bg bg-manhattan-dim"  id="bgManhattanDim"  data-src="./assets/study/bg_manhattan_dim.jpg"  alt="" decoding="async">

    <!-- Real-Time Optical Layers -->
    <div class="room-veil" id="roomVeil" aria-hidden="true"></div>
    <div class="room-weather" aria-hidden="true"><i class="street-mist"></i><i class="window-frost"></i></div>
    <div class="storm-flash" id="stormFlash" aria-hidden="true"></div>
    <div class="rain-window" id="rainGlCanvas" aria-hidden="true" hidden></div>
    <div class="atmo-window" id="atmoCanvas" aria-hidden="true" hidden></div>
    <div class="tower-beacon" aria-hidden="true"></div>
    <button id="deskPull" type="button" aria-label="拉开桌上的抽屉，两案对读" aria-haspopup="dialog"></button>
    </div>
    <div class="room-weather" aria-hidden="true"><i class="stadium-light"></i></div>
    <canvas id="dustCanvas" width="400" height="340" aria-hidden="true"></canvas>
    <div class="caustic-pulse" id="causticPulse" aria-hidden="true"></div>

    <!-- 4 Independent Studio-Photographed Hardcover Books on the Saddle-Leather Desk Blotter -->
    <main class="books-stage" aria-label="书房藏书">
      <!-- Atmospheric upward haze cones behind the books from the front-bottom gallery footlights -->
      <div class="footlight-haze" id="footlightHaze" aria-hidden="true">
        <span class="footlight-beam" data-beam="0"></span>
        <span class="footlight-beam" data-beam="1"></span>
        <span class="footlight-beam" data-beam="2"></span>
        <span class="footlight-beam" data-beam="3"></span>
      </div>

      <button type="button" class="book-slot hero-book" data-idx="0" style="--book-mask: url('./assets/study/book01_tokeru_real.webp');" aria-label="翻开阅读《百亿深渊：大王制纸第三代掌门人井川意高如何把 106.8 亿日元融化在牌桌上》">
        <span class="book-cast" aria-hidden="true"></span>
        <span class="book-ao" aria-hidden="true"></span>
        <img class="book-reflection" src="./assets/study/book01_tokeru_real.webp" alt="" aria-hidden="true">
        <img class="book-img" src="./assets/study/book01_tokeru_real.webp" alt="百亿深渊" fetchpriority="high">
        <span class="book-light-shade" aria-hidden="true"></span>
        <span class="book-light-wash" aria-hidden="true"></span>
        <span class="book-foil-sheen" aria-hidden="true"></span>
      </button>

      <button type="button" class="book-slot hero-book" data-idx="1" style="--book-mask: url('./assets/study/book02_homeplate_real.webp');" aria-label="翻开阅读《本垒失守：大谷翔平如何被最信任的贴身翻译从私人账户掏空 1,697 万美元》">
        <span class="book-cast" aria-hidden="true"></span>
        <span class="book-ao" aria-hidden="true"></span>
        <img class="book-reflection" src="./assets/study/book02_homeplate_real.webp" alt="" aria-hidden="true">
        <img class="book-img" src="./assets/study/book02_homeplate_real.webp" alt="本垒失守" fetchpriority="high">
        <span class="book-light-shade" aria-hidden="true"></span>
        <span class="book-light-wash" aria-hidden="true"></span>
        <span class="book-foil-sheen" aria-hidden="true"></span>
      </button>

      <button type="button" class="book-slot sealed-book" data-idx="2" style="--book-mask: url('./assets/study/book03_teaser_real.webp');" aria-label="未启封档案 03">
        <span class="book-cast" aria-hidden="true"></span>
        <span class="book-ao" aria-hidden="true"></span>
        <img class="book-reflection" src="./assets/study/book03_teaser_real.webp" alt="" loading="lazy" aria-hidden="true">
        <img class="book-img" src="./assets/study/book03_teaser_real.webp" alt="未启封档案 03" loading="lazy">
        <span class="book-light-shade" aria-hidden="true"></span>
        <span class="book-light-wash" aria-hidden="true"></span>
        <span class="book-foil-sheen" aria-hidden="true"></span>
      </button>

      <button type="button" class="book-slot sealed-book" data-idx="3" style="--book-mask: url('./assets/study/book04_teaser_real.webp');" aria-label="未启封档案 04">
        <span class="book-cast" aria-hidden="true"></span>
        <span class="book-ao" aria-hidden="true"></span>
        <img class="book-reflection" src="./assets/study/book04_teaser_real.webp" alt="" loading="lazy" aria-hidden="true">
        <img class="book-img" src="./assets/study/book04_teaser_real.webp" alt="未启封档案 04" loading="lazy">
        <span class="book-light-shade" aria-hidden="true"></span>
        <span class="book-light-wash" aria-hidden="true"></span>
        <span class="book-foil-sheen" aria-hidden="true"></span>
      </button>

      <!-- Recessed Architectural Gallery Footlight Row Seated in Front & Below the 4 Books -->
      <div class="footlight-rail" id="footlightRail" aria-hidden="true">
        <span class="footlight-track" id="footlightTrack"></span>
        <span class="footlight-pod" data-pod="0"><span class="footlight-pool"></span><span class="footlight-lamp is-left"><span class="footlight-emitter"></span></span><span class="footlight-lamp is-right"><span class="footlight-emitter"></span></span></span>
        <span class="footlight-pod" data-pod="1"><span class="footlight-pool"></span><span class="footlight-lamp is-left"><span class="footlight-emitter"></span></span><span class="footlight-lamp is-right"><span class="footlight-emitter"></span></span></span>
        <span class="footlight-pod" data-pod="2"><span class="footlight-pool"></span><span class="footlight-lamp is-left"><span class="footlight-emitter"></span></span><span class="footlight-lamp is-right"><span class="footlight-emitter"></span></span></span>
        <span class="footlight-pod" data-pod="3"><span class="footlight-pool"></span><span class="footlight-lamp is-left"><span class="footlight-emitter"></span></span><span class="footlight-lamp is-right"><span class="footlight-emitter"></span></span></span>
      </div>
    </main>

    <!-- Invisible Tactile Hotspots Over Real Photographed Lamp, Whisky Glass & Casino Chips -->
    <button type="button" class="room-hotspot hs-lamp" id="hsLamp" aria-label="切换桌面台灯光影">
      <span class="hotspot-tip">{ICO_LAMP_ON}点击台灯切换光影</span>
    </button>
    <button type="button" class="room-hotspot hs-whisky" id="hsWhisky" aria-label="轻晃威士忌杯">
      <span class="hotspot-tip">{ICO_GLASS}轻晃酒杯</span>
    </button>
    <button type="button" class="room-hotspot hs-chips" id="hsChips" aria-label="轻拨筹码">
      <span class="hotspot-tip">{ICO_CHIP}拨动筹码 · 抽一句牌桌心理学</span>
    </button>
  </div>
</div>

<div class="cinema-vignette" aria-hidden="true"></div>

<nav class="study-nav" aria-label="书房">
  <a class="series-brand" href="{x_url_esc}" target="_blank" rel="noopener noreferrer" aria-label="天价赌局 · {author_esc} {handle_esc}">天价赌局<small>PRIVATE ARCHIVE</small></a>
  <div class="utilities">
    <span class="place-time" id="jstClock"></span>
    <a id="enterNassau" href="?room=sbf" aria-haspopup="dialog" aria-label="进入拿骚书房，SBF 第七版"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m16.6 7.4-2.8 6.4-6.4 2.8 2.8-6.4Z"/></svg>拿骚<small>SBF</small></a>
    <a class="flight-link" href="offline.html" aria-label="离线阅读"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 14v5a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5"/></svg>离线阅读</a>
    <button class="sound-switch" id="audioToggle" title="开启或静音书房环境声和桌面音效" aria-label="书房声音" type="button">{ICO_MUTE}</button>
    <button class="nudge-sound" id="listenCue" hidden type="button">听听桌边的声音</button>
  </div>
</nav>
<header class="study-title" id="bookCaption" aria-label="当前选书">
  <div id="titleText" aria-live="polite" aria-atomic="true">
    <div class="volume-name" id="capNo">VOL. 01 · TOKYO</div>
    <h1 id="capTitle">百亿深渊</h1>
    <p id="capMeta">七家公司借给一个人的 106.8 亿日元</p>
  </div>
  <div class="title-choices">
    <button type="button" id="inspectCover" aria-haspopup="dialog" aria-label="检视封面书签"><svg width="15" height="20" viewBox="0 0 18 22" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M3 2h12v18l-6-4-6 4Z"/><path d="m9 5 2 3-2 3-2-3Z"/></svg><span>封面书签</span></button>
    <a id="shelfAction" href="bookshelf.html" rel="noopener noreferrer"><span class="action-line"><span id="openLabel">翻开阅读</span><span aria-hidden="true">→</span></span><small id="lastPlace" hidden></small></a>
    <a id="browseBook" href="bookshelf.html" hidden>目录</a>
  </div>
</header>
<footer class="study-base">
  <button class="file-pull" id="openCaseFile" type="button" aria-label="拉开抽屉，对照两起案件" aria-haspopup="dialog">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M3 12 6 5h12l3 7v7H3zM3 12h6l1.5 2h3L15 12h6M8 8h8"/></svg>
    <span>两案对读</span>
  </button>
  <button type="button" class="hint-pill" aria-label="寻找桌上的线索"></button>
</footer>
{case_file}

<!-- Whisper Toast -->
<div class="study-toast" id="studyToast" role="status" aria-live="polite"></div>

<!-- 3D Physical Book-Opening Choreography Theater -->
<div class="book-open-theater" id="bookOpenTheater" aria-hidden="true">
  <div class="open-book-rig">
    <img class="open-book-edge" src="./assets/study/book01_tokeru_real.webp" alt="">
    <div class="open-book-flyleaf">
      <div class="flyleaf-no" id="flyleafNo">PLATE 01 · 天价赌局</div>
      <div class="flyleaf-title" id="flyleafTitle">百亿深渊</div>
      <div class="flyleaf-sub" id="flyleafSub">大王制纸第三代掌门人井川意高如何把 106.8 亿日元融化在牌桌上</div>
    </div>
    <div class="open-book-cover-leaf">
      <img id="flyleafCoverImg" src="./assets/study/book01_tokeru_real.webp" alt="">
    </div>
  </div>
  <span id="openingStatus" class="study-opening-status" hidden>正在翻开…</span>
</div>

<script src="rain-glass.js"></script>
<script src="study-atmosphere.js"></script>
<script src="study-sound.js"></script>
<script src="reading-clock.js" defer></script>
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
  const atmoHost = document.getElementById("atmoCanvas");
  const atmo = window.StudyAtmosphere?.makeSurface(atmoHost);
  const veil = document.getElementById("roomVeil");
  const BOOK_SCENES = ["tokyo", "locker", "mayfair", "manhattan"];
  const SCENE_INFO = {{
    tokyo:     {{idx:0, zone:"Asia/Tokyo", city:"TOKYO", room:"东京雨夜", sub:"七家公司借给一个人的 106.8 亿日元"}},
    locker:    {{idx:1, zone:"America/Los_Angeles", city:"LOS ANGELES · CLUBHOUSE", room:"深夜更衣室", sub:"从大谷翔平账户转走的 1,697 万美元"}},
    mayfair:   {{idx:2, zone:"Europe/London", city:"LONDON · MAYFAIR", room:"梅费尔夜雾", sub:"这本书还没有启封"}},
    manhattan: {{idx:3, zone:"America/New_York", city:"NEW YORK · MANHATTAN", room:"曼哈顿雪夜", sub:"这本书还没有启封"}}
  }};
  const plates = {{
    tokyo:     {{ on: "bgTokyoWarm",     off: "bgTokyoNeon" }},
    locker:    {{ on: "bgGinzaWarm",     off: "bgGinzaDim" }},
    mayfair:   {{ on: "bgMayfairWarm",   off: "bgMayfairDim" }},
    manhattan: {{ on: "bgManhattanWarm", off: "bgManhattanDim" }}
  }};
  let stamp = 0;
  let tall = false;
  let activeImage;
  let activePath = "";
  let preferredLight = "on";
  const roomArt = document.querySelector(".room-art");
  const unavailable = new Set();
  if (document.documentElement.dataset.arrival==="home") body.classList.add("is-developed");
  // Keep the covers usable even if the backdrop takes several seconds to load.
  const revealTimer = setTimeout(() => body.classList.add("is-developed"), 450);

  try {{
    const theme = localStorage.getItem("mag-theme");
    if (theme === "sepia" || (theme === "light" && localStorage.getItem("mag-theme-gen") === "night")) body.dataset.paper = "light";
    let scene = localStorage.getItem("dr-study-scene");
    const light = localStorage.getItem("dr-study-light");
    if (scene === "ginza") scene = "locker";
    if (scene && Object.prototype.hasOwnProperty.call(plates, scene)) body.dataset.scene = scene;
    if (light === "on" || light === "off") {{
      body.dataset.light = light;
      preferredLight = light;
    }}
  }} catch (_) {{}}

  function platePath(scene, light) {{
    const plate = document.getElementById(plates[scene][light]);
    const portrait = tall && !unavailable.has(plate.id);
    return {{ plate, portrait, path: plate.dataset.src.replace(".jpg", portrait ? "_tall.webp" : ".jpg") }};
  }}

  // Decode each plate once. Never exchange the room under an undecoded photo.
  const developing = new Map();
  function isReady(info) {{
    return info.plate.getAttribute("src") === info.path && info.plate.complete && info.plate.naturalWidth;
  }}
  function preloadPlate(scene, light, intent=false) {{
    const info = platePath(scene, light);
    if (isReady(info)) return Promise.resolve(info.plate);
    if (developing.has(info.path)) return developing.get(info.path);
    const img = new Image();
    img.fetchPriority = intent ? "high" : "low";
    img.decoding = "async";
    img.src = info.path;
    const task = img.decode().then(() => {{
      if (platePath(scene,light).path === info.path && info.plate !== activeImage &&
          !info.plate.classList.contains("is-under")) info.plate.src = info.path;
      return img;
    }}, () => {{
      if (!info.portrait) return null;
      unavailable.add(info.plate.id);
      return preloadPlate(scene, light, intent);
    }}).finally(() => developing.delete(info.path));
    developing.set(info.path, task);
    return task;
  }}
  function warmNextRoom() {{
    if (navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType||"") || document.hidden) return;
    const sc=body.dataset.scene;
    preloadPlate(sc, preferredLight === "on" ? "off" : "on");
    preloadPlate(BOOK_SCENES[(SCENE_INFO[sc].idx+1)%4],preferredLight);
  }}
  let idleWarm;
  function warmLater() {{
    clearTimeout(idleWarm);
    idleWarm=setTimeout(()=>{{
      if (window.requestIdleCallback) requestIdleCallback(warmNextRoom,{{timeout:2400}});
      else warmNextRoom();
    }},1200);
  }}

  function hydrateActiveRoom(prepared=null, duration=330) {{
    const scene = Object.prototype.hasOwnProperty.call(plates, body.dataset.scene) ? body.dataset.scene : "tokyo";
    const plate = document.getElementById(plates[scene][body.dataset.light]);
    const portrait = tall && !unavailable.has(plate.id);
    const path = plate.dataset.src.replace(".jpg", portrait ? "_tall.webp" : ".jpg");
    const key = ++stamp;
    if (scene !== "tokyo") rain?.configure(null);
    if (scene !== "manhattan" && scene !== "mayfair") atmo?.configure(null);
    if (activeImage === plate && activePath === path) {{
      if (body.hasAttribute("data-gallery")) return;
      if (scene === "tokyo") rain?.configure(plate, portrait);
      else if (scene === "manhattan" || scene === "mayfair") atmo?.configure(scene, portrait);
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
          duration, easing:"cubic-bezier(.35,0,.18,1)"
        }});
        mix.onfinish = () => previous.classList.remove("is-under");
      }}
      activeImage = photo;
      activePath = path;
      clearTimeout(revealTimer);
      const firstFrame = !body.classList.contains("is-developed");
      body.classList.add("is-developed");
      if (firstFrame) warmLater();
      window.dispatchEvent(new Event("study-room-ready"));
      if (body.hasAttribute("data-gallery")) return;
      if (scene === "tokyo") rain?.configure(photo, portrait);
      else if (scene === "manhattan" || scene === "mayfair") atmo?.configure(scene, portrait);
    }}
    if (prepared && prepared.getAttribute("src") === path && prepared.naturalWidth) {{
      show(prepared); return;
    }}
    if (plate.getAttribute("src") === path && plate.complete && plate.naturalWidth) {{
      show(plate);
      return;
    }}
    preloadPlate(scene,body.dataset.light,true).then(img => {{
      if (key !== stamp) return;
      if (!img) {{
        // The covers and links remain usable even without a backdrop.
        body.classList.add("is-developed");
        window.dispatchEvent(new Event("study-room-ready"));
        if (!activeImage) showToast("窗景暂时没能加载。仍可翻书阅读。",2400);
        return;
      }}
      if (path !== img.getAttribute("src")) hydrateActiveRoom(img);
      else show(img);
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

  function updateJstClock() {{
    const info = SCENE_INFO[body.dataset.scene] || SCENE_INFO.tokyo;
    const time = new Intl.DateTimeFormat("en-GB",{{timeZone:info.zone,hour:"2-digit",minute:"2-digit",hourCycle:"h23"}}).format(new Date());
    jstClock.textContent = info.city+"  /  "+time;
  }}
  setInterval(updateJstClock, 30000);
  function syncButtons() {{
    const lit = body.dataset.light==="on";
    for (const lamp of document.querySelectorAll("#hsLamp,#hsLockerLamp")) {{
      lamp.setAttribute("aria-pressed",String(lit));
      lamp.setAttribute("aria-label",lit?"关台灯":"开台灯");
    }}
    updateJstClock();
    if (!window.ResizeObserver) requestAnimationFrame(syncFootlights);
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

  const audio = window.StudySound?.attach(document.getElementById("audioToggle"), SVG_SOUND, SVG_MUTE);

  let txStamp=0;
  let pendingRoom=null;
  let veilEffect, shelfMotion;
  function placeShelf(scene, duration) {{
    // Keep the same book spines and rail under the pointer. The destination
    // still uses its own measured shelf and the native hit targets follow it.
    const animate=!prefersReduced && shelf.animate && !body.classList.contains("is-hand-view");
    const from=animate && shelf.getBoundingClientRect();
    shelfMotion?.cancel();
    body.dataset.scene=scene;
    if (!from?.width) return;
    const to=shelf.getBoundingClientRect();
    if (!to.width) return;
    const dx=from.left+from.width/2-to.left-to.width/2;
    const dy=from.bottom-to.bottom;
    if (Math.abs(dx)+Math.abs(dy)+Math.abs(from.width-to.width)<.5) return;
    shelfMotion=shelf.animate([
      {{transform:"translate3d("+dx+"px,"+dy+"px,0) scale("+from.width/to.width+")"}},
      {{transform:"none"}}
    ],{{duration,easing:"cubic-bezier(.35,0,.18,1)"}});
  }}
  function switchBookAndScene(targetIdx, targetScene) {{
    if (isOpening || !Object.hasOwn(plates,targetScene)) return;
    const tx=++txStamp;
    chooseBook(targetIdx);
    pendingRoom=targetScene;
    if (targetScene===body.dataset.scene) {{
      pendingRoom=null;
      veilEffect?.cancel();
      scheduleStorm();
      return;
    }}
    stopStorm();
    const start=performance.now(), light=preferredLight;
    const info=platePath(targetScene,light);
    const warm=Boolean(isReady(info));
    const ready=preloadPlate(targetScene, light,true);
    const duration=warm?280:420;
    veilEffect?.cancel();
    if (!prefersReduced && veil.animate) {{
      veilEffect=veil.animate([{{opacity:0}},{{opacity:.40,offset:.39}},{{opacity:0}}],
        {{duration,easing:"ease-in-out"}});
    }}
    // If the user changes rooms, orientation or light while decoding, only the
    // most recent intent may update the photo, toys, sound and saved selection.
    ready.then(img=>{{
      if (tx!==txStamp || isOpening) return;
      const current=platePath(targetScene,preferredLight);
      if (light!==preferredLight || current.path!==info.path)
        return switchBookAndScene(targetIdx,targetScene);
      pendingRoom=null;
      if (!img) {{
        chooseBook(SCENE_INFO[body.dataset.scene].idx);
        scheduleStorm();
        showToast("房间暂时没能打开，轻点书封重试。",2300);
        return;
      }}
      const reveal=()=>{{
        if (tx!==txStamp || isOpening) return;
        if (platePath(targetScene,preferredLight).path!==info.path)
          return switchBookAndScene(targetIdx,targetScene);
        stopStorm();
        placeShelf(targetScene,duration);
        body.dataset.light=preferredLight;
        try {{localStorage.setItem("dr-study-scene",targetScene);}} catch (_) {{}}
        // The decoded image is reused on the very first visit as well.
        hydrateActiveRoom(isReady(current)?current.plate:img, duration);
        syncButtons();
        audio?.scene();
        scheduleStorm();
        warmLater();
      }};
      if (prefersReduced || performance.now()-start>120) reveal();
      else requestAnimationFrame(reveal);
    }});
  }}
  function setLight(lt) {{
    preferredLight=lt==="off"?"off":"on";
    try {{localStorage.setItem("dr-study-light",preferredLight);}} catch (_) {{}}
    body.dataset.light=preferredLight;
    hydrateActiveRoom();
    syncButtons();
    audio?.play("lamp");
    if (pendingRoom) switchBookAndScene(SCENE_INFO[pendingRoom].idx,pendingRoom);
  }}
  const hsLamp=document.getElementById("hsLamp");
  document.addEventListener("DOMContentLoaded",syncButtons);
  hsLamp.addEventListener("click",()=>setLight(preferredLight==="on"?"off":"on"));

  var hsWhisky = document.getElementById("hsWhisky");
  var causticPulse = document.getElementById("causticPulse");
  if (hsWhisky) {{
    hsWhisky.addEventListener("click", function () {{
      if (causticPulse) {{
        causticPulse.classList.add("is-clink");
        setTimeout(function () {{ causticPulse.classList.remove("is-clink"); }}, 520);
      }}
    }});
  }}

  var hsChips = document.getElementById("hsChips");
  if (hsChips) {{
    hsChips.addEventListener("click", function () {{
      var q = QUOTES[quoteIdx % QUOTES.length];
      quoteIdx += 1;
      showToast("「" + q + "」", 4400);
    }});
  }}

  // ---------- 3D PHYSICAL BOOK-OPENING CHOREOGRAPHY INTO THE CONTENTS ----------
  var isOpening = false;
  var openEffects = [], openTimers = [];
  const theater = document.getElementById("bookOpenTheater");
  const statusLine = document.getElementById("openingStatus");
  function resetOpening() {{
    window.StudyPassage?.cancel?.();
    isOpening=false;
    openEffects.splice(0).forEach(effect=>effect.cancel());
    openTimers.splice(0).forEach(clearTimeout);
    theater.classList.remove("is-active");
    body.classList.remove("is-unbinding");
    statusLine.hidden=true;
    openLabel.textContent=browse.hidden?"翻开阅读":"继续阅读";
    scheduleEffects();
    scheduleStorm();
  }}
  function launchBookOpen(href, meta, continuing=false) {{
    if (isOpening) return;
    isOpening=true;
    stopStorm();
    ++txStamp;
    pendingRoom=null;
    const scene=meta.scene;
    window.StudyPassage?.remember(href);
    try {{localStorage.setItem("dr-study-scene",scene);}} catch (_) {{}}
    audio?.play("page");
    if (continuing || prefersReduced || !theater.animate) {{
      // The last page is already bookmarked. Carry the room directly into
      // the passage instead of replaying the cover and the title leaf.
      location.assign(href);
      openTimers.push(setTimeout(()=>{{openLabel.textContent=continuing?"正在续读…":"正在翻开…";}},800));
      openTimers.push(setTimeout(resetOpening,9000));
      return;
    }}
    window.StudyPassage?.prepare?.(href,true);
    const book=bookSlots[picked].querySelector(".book-img");
    const from=book.getBoundingClientRect();
    const rig=theater.querySelector(".open-book-rig");
    const cover=theater.querySelector(".open-book-cover-leaf");
    document.getElementById("flyleafNo").textContent="天价赌局  /  "+(picked===0?"第一册":"第二册");
    document.getElementById("flyleafTitle").textContent=meta.flyTitle;
    document.getElementById("flyleafSub").textContent=SCENE_INFO[scene].sub;
    // Both parts use the exact jacket that has already decoded on the shelf.
    // The text block, spine and ribbon stay behind as the board swings open.
    const jacket=book.currentSrc || book.src;
    rig.querySelector(".open-book-edge").src=jacket;
    document.getElementById("flyleafCoverImg").src=jacket;
    theater.classList.add("is-active");
    body.classList.add("is-unbinding");
    scheduleEffects();
    const to=document.getElementById("flyleafCoverImg").getBoundingClientRect();
    const x=from.x+from.width/2-to.x-to.width/2;
    const y=from.y+from.height/2-to.y-to.height/2;
    // Let the title leaf occupy the space the cover is leaving. Keep it
    // centred as the camera moves in, with visible paper on both sides.
    openEffects.push(rig.animate([
      {{transform:"translate3d("+x+"px,"+y+"px,0) scale("+from.width/to.width+","+from.height/to.height+")",
        easing:"cubic-bezier(.22,.05,.22,1)"}},
      {{transform:"translate3d(0,0,0) scale(.98)",offset:.4,easing:"cubic-bezier(.38,0,.20,1)"}},
      {{transform:"translate3d(43%,0,0) scale(1.045)"}}
    ],{{duration:630,fill:"both"}}));
    const turn=cover.animate([{{transform:"rotateY(0deg)"}},{{transform:"rotateY(-153deg)"}}],
      {{delay:168,duration:445,easing:"cubic-bezier(.39,0,.25,1)",fill:"both"}});
    openEffects.push(turn);
    // No full-viewport blur. The paper remains on screen until the next
    // document can paint, even when a link takes longer than the animation.
    turn.finished.then(()=>{{
      if (!isOpening) return;
      location.assign(href);
      openTimers.push(setTimeout(()=>{{statusLine.hidden=false;}},800));
      openTimers.push(setTimeout(resetOpening,9000));
    }}).catch(()=>{{}});
  }}
  window.addEventListener("keydown",event=>{{
    if (event.key==="Escape" && isOpening) {{
      resetOpening();
      chooseBook(SCENE_INFO[body.dataset.scene].idx);
      try {{localStorage.setItem("dr-study-scene",body.dataset.scene);}} catch (_) {{}}
    }}
  }});

  var bookSlots = Array.prototype.slice.call(document.querySelectorAll(".book-slot"));
  var footlightPods = Array.prototype.slice.call(document.querySelectorAll(".footlight-pod"));
  var footlightBeams = Array.prototype.slice.call(document.querySelectorAll(".footlight-beam"));
  var footlightTrack = document.getElementById("footlightTrack");

  function syncFootlights() {{
    var stageEl = document.querySelector(".books-stage");
    if (!stageEl || !bookSlots?.length) return;
    var sw = stageEl.clientWidth;
    if (!sw) return;
    var minL = sw, maxR = 0;
    // Measure the four book footprints before changing any CSS variables.
    const rects=bookSlots.map(slot=>[slot.offsetWidth,slot.offsetLeft]);
    rects.forEach(function (rect, i) {{
      var w = rect[0];
      if (!w) return;
      var l = rect[1];
      var cxPct = ((l + w * 0.5) / sw * 100).toFixed(3) + "%";
      var wPct = (w / sw * 100).toFixed(3) + "%";
      if (footlightPods[i]) {{
        footlightPods[i].style.setProperty("--fx", cxPct);
        footlightPods[i].style.setProperty("--fw", wPct);
      }}
      if (footlightBeams[i]) {{
        footlightBeams[i].style.setProperty("--fx", cxPct);
        footlightBeams[i].style.setProperty("--fw", wPct);
      }}
      if (l < minL) minL = l;
      if (l + w > maxR) maxR = l + w;
    }});
    if (footlightTrack && maxR > minL) {{
      var pad = Math.min(10, sw * 0.012);
      var tl = Math.max(0, minL - pad);
      var tw = Math.min(sw, maxR + pad) - tl;
      footlightTrack.style.setProperty("--track-l", (tl / sw * 100).toFixed(3) + "%");
      footlightTrack.style.setProperty("--track-w", (tw / sw * 100).toFixed(3) + "%");
    }}
  }}
  window.addEventListener("load", syncFootlights);
  if (window.ResizeObserver) new ResizeObserver(syncFootlights).observe(document.querySelector(".books-stage"));
  bookSlots.forEach(function (slot) {{
    slot.querySelector(".book-img")?.addEventListener("load", syncFootlights);
  }});

  bookSlots.forEach(function (slot) {{
    var idx = Number(slot.getAttribute("data-idx") || 0);
    var meta = BOOKS_META[idx] || BOOKS_META[0];
    var isHero = slot.classList.contains("hero-book");

    function warm() {{
      if (!navigator.connection?.saveData) preloadPlate(meta.scene,preferredLight);
    }}
    slot.addEventListener("pointerenter",warm,{{passive:true}});
    slot.addEventListener("focus",warm);
    for (const name of ["mouseenter","focus","mouseleave","blur"]) {{
      slot.addEventListener(name,()=>{{
        const over=name==="mouseenter" || name==="focus";
        footlightPods[idx]?.classList.toggle("is-hover",over);
        footlightBeams[idx]?.classList.toggle("is-hover",over);
      }});
    }}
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

    slot.addEventListener("keydown", function (e) {{
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {{
        e.preventDefault();
        var nxtIdx = (idx + (e.key === "ArrowRight" ? 1 : -1) + bookSlots.length) % bookSlots.length;
        bookSlots[nxtIdx]?.focus();
        switchBookAndScene(nxtIdx, BOOKS_META[nxtIdx]?.scene || BOOK_SCENES[nxtIdx]);
      }}
    }});

    slot.addEventListener("click", function () {{
      if (isOpening) return;
      var targetScene = meta.scene || BOOK_SCENES[idx] || "tokyo";
      var curScene = body.getAttribute("data-scene") || "tokyo";
      if (idx !== picked || curScene !== targetScene) {{
        switchBookAndScene(idx, targetScene);
        return;
      }}
      if (meta.live && meta.href) {{
        launchBookOpen(action.getAttribute("href"), meta, !browse.hidden);
      }} else {{
        audio?.play("seal");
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
  let picked = (SCENE_INFO[body.dataset.scene] || SCENE_INFO.tokyo).idx;
  const browse=document.getElementById("browseBook");
  const openLabel=document.getElementById("openLabel");
  const lastPlace=document.getElementById("lastPlace");
  function chooseBook(index) {{
    const changed=index!==picked;
    picked=(index+bookSlots.length)%bookSlots.length;
    const meta=BOOKS_META[picked],info=SCENE_INFO[meta.scene];
    const plateButton=document.getElementById("inspectCover");
    plateButton.hidden=!meta.live;
    plateButton.dataset.volume=String(picked+1);
    bookSlots.forEach((book,i)=>{{
      book.classList.toggle("is-picked",i===picked && picked>0);
      book.classList.toggle("is-active-book",i===picked);
      book.setAttribute("aria-pressed",String(i===picked));
      footlightPods[i]?.classList.toggle("is-active", i===picked);
      footlightBeams[i]?.classList.toggle("is-active", i===picked);
    }});
    capNo.textContent=(meta.live?"VOL. ":"ARCHIVE ")+"0"+(picked+1)+"  ·  "+info.city;
    capTitle.textContent=meta.flyTitle || info.room;
    capMeta.textContent=info.sub;
    if (changed && !prefersReduced && Element.prototype.animate) {{
      const title=document.getElementById("titleText");
      title.getAnimations().forEach(effect=>effect.cancel());
      title.animate([{{opacity:.35,transform:"translateY(4px)"}},{{opacity:1,transform:"none"}}],
        {{duration:260,easing:"ease-out"}});
    }}
    let saved;
    if (meta.live) {{
      try {{
        const r=JSON.parse(localStorage.getItem((picked?"b2-":"")+"mag-last-read-v2"));
        if (typeof r?.epKey==="string" && /^ep[0-9]{{2}}$/.test(r.epKey) && +r.epKey.slice(2)>0 &&
            +r.epKey.slice(2)<=(picked?8:24) && Number.isFinite(r.pct) && r.pct>=1 && r.pct<=92) saved=r;
      }} catch (_) {{}}
    }}
    openLabel.textContent=saved?"继续阅读":meta.live?"翻开阅读":"关注新书";
    action.href=saved?(picked?"mizuhara/":"")+saved.epKey+".html":meta.live?meta.href:X_URL;
    action.target=meta.live?"_self":"_blank";
    const place=saved?"第 "+Number(saved.epKey.slice(2))+(picked?" 章":" 集"):"";
    const percent=saved?Math.round(saved.pct)+"%":"";
    lastPlace.hidden=!saved;
    lastPlace.textContent=saved?place+"　·　"+percent:"";
    action.setAttribute("aria-label",saved?"继续阅读"+place+"，已读 "+percent:openLabel.textContent);
    browse.hidden=!saved;
    if (saved) browse.href=meta.href;
  }}
  chooseBook(picked);
  window.addEventListener("storage",event=>{{
    if (!isOpening && (!event.key || event.key===(picked?"b2-":"")+"mag-last-read-v2")) chooseBook(picked);
  }});
  for (const link of [action,browse]) link.addEventListener("click",event=>{{
    if (!BOOKS_META[picked].live || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.button) return;
    event.preventDefault();
    launchBookOpen(link.getAttribute("href"),BOOKS_META[picked],link===action && !browse.hidden);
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
      const nextIdx = (picked + (dx < 0 ? 1 : -1) + bookSlots.length) % bookSlots.length;
      switchBookAndScene(nextIdx, BOOKS_META[nextIdx]?.scene || BOOK_SCENES[nextIdx]);
    }}
    dragStart = null;
  }}, {{ passive:false }});
  window.addEventListener("pageshow", function (event) {{
    syncButtons();
    if (!event.persisted) return;
    resetOpening();
    chooseBook(SCENE_INFO[body.dataset.scene].idx);
    resizeStageWorld();
  }});

  // ---------- DESKTOP-ONLY 2.5D PARALLAX ----------
  var targetPx = 0, targetPy = 0, curPx = 0, curPy = 0;
  if (isFinePointer) {{
    window.addEventListener("mousemove", function (e) {{
      if (isMobileView() || prefersReduced || body.hasAttribute("data-gallery") || body.classList.contains("is-hand-view")) return;
      targetPx = (e.clientX / window.innerWidth) - 0.5;
      targetPy = (e.clientY / window.innerHeight) - 0.5;
      if (!effectFrame) scheduleEffects();
    }}, {{ passive: true }});
  }}

  var dustCanvas = document.getElementById("dustCanvas");
  var stormFlash = document.getElementById("stormFlash");
  var dCtx = dustCanvas ? dustCanvas.getContext("2d") : null;
  const mote = document.createElement("canvas");
  mote.width=mote.height=32;
  const moteCtx=mote.getContext("2d");
  const falloff=moteCtx.createRadialGradient(16,16,0,16,16,16);
  falloff.addColorStop(0,"#ffdea0");
  falloff.addColorStop(1,"#ffc87800");
  moteCtx.fillStyle=falloff;
  moteCtx.fillRect(0,0,32,32);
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

  let stormTimer, glow;
  function stopStorm() {{
    clearTimeout(stormTimer);
    glow?.cancel();
    audio?.stopThunder();
  }}
  function stormAllowed() {{
    return body.dataset.scene === "tokyo" && !document.hidden && !body.hasAttribute("data-gallery") &&
      !reduceMotion.matches && !navigator.connection?.saveData;
  }}
  function scheduleStorm() {{
    stopStorm();
    if (!stormAllowed()) return;
    function strike() {{
      if (!stormAllowed()) return;
      if (!rainHost.hidden && stormFlash?.style.clipPath) {{
        glow = stormFlash.animate([
          {{opacity:0}}, {{opacity:.72 + Math.random()*.28, offset:.13}},
          {{opacity:.21, offset:.48}}, {{opacity:0}}
        ], 780);
        audio?.thunder();
      }}
      stormTimer = setTimeout(strike, 34000 + Math.random()*38000);
    }}
    stormTimer = setTimeout(strike, 16000 + Math.random()*14000);
  }}
  document.addEventListener("visibilitychange", scheduleStorm);
  window.addEventListener("pagehide", stopStorm);
  window.addEventListener("pageshow", scheduleStorm);
  reduceMotion.addEventListener?.("change", scheduleStorm);
  navigator.connection?.addEventListener?.("change", scheduleStorm);
  scheduleStorm();
  var lastFrameMs = 0;
  var effectFrame = 0;
  function scheduleEffects() {{
    if (effectFrame) cancelAnimationFrame(effectFrame);
    effectFrame = 0;
    if (document.hidden || isOpening || body.hasAttribute("data-gallery") || body.hasAttribute("data-light-render") || isMobileView() || prefersReduced || navigator.connection?.saveData) {{
      dCtx?.clearRect(80,320,400,340);
      return;
    }}
    if (dCtx) {{
      const scale=Math.min(3,Math.max(1,dustCanvas.clientWidth*devicePixelRatio/400));
      const width=Math.round(400*scale),height=Math.round(340*scale);
      if (dustCanvas.width!==width || dustCanvas.height!==height) {{
        dustCanvas.width=width;dustCanvas.height=height;
      }}
      dCtx.setTransform(width/400,0,0,height/340,-80*width/400,-320*height/340);
    }}
    lastFrameMs=0;
    effectFrame = requestAnimationFrame(tick);
  }}
  new MutationObserver(scheduleEffects).observe(body,{{attributes:true,attributeFilter:["data-light"]}});
  document.addEventListener("visibilitychange", scheduleEffects);
  document.addEventListener("nassau-thunder", () => {{
    if (body.dataset.excursion==="nassau" && !document.hidden && !reduceMotion.matches) audio?.thunder();
  }});
  // Don't keep a whole second room rendering under an opaque inspection or a side room.
  document.addEventListener("study-gallery", event => {{
    body.toggleAttribute("data-gallery", Boolean(event.detail));
    audio?.scene();
    if (event.detail) {{
      rain?.configure(null);
      atmo?.configure(null);
    }} else hydrateActiveRoom();
    previousTick=0;
    scheduleEffects();
    scheduleStorm();
  }});
  window.addEventListener("resize", scheduleEffects, {{passive:true}});
  navigator.connection?.addEventListener?.("change", scheduleEffects);
  reduceMotion.addEventListener?.("change", function () {{
    prefersReduced = reduceMotion.matches;
    if (prefersReduced) {{
      shelfMotion?.cancel();
      veilEffect?.cancel();
      openEffects.forEach(effect=>effect.finish());
    }}
    scheduleEffects();
  }});
  // Back off decorative effects on a sustained run of missed frames.
  // Sample after settling, independent of screen size and browser identity.
  let previousTick=0, samples=0, slowTicks=0;
  function tick(now) {{
    if (previousTick && now-previousTick<180) {{
      samples++;
      if (now-previousTick>36) slowTicks++;
      if (samples===16) {{
        if (slowTicks>=6) {{
          body.setAttribute("data-light-render","");
          stageWorld.style.transform="";
          scheduleEffects();
          return;
        }}
        samples=slowTicks=0;
      }}
    }}
    const dt=previousTick ? Math.min(50,Math.max(0,now-previousTick)) : 1000/60;
    previousTick=now;
    const moving=isFinePointer && Math.abs(targetPx-curPx)+Math.abs(targetPy-curPy)>.0002;
    const lit=body.dataset.light==="on";
    effectFrame = lit || moving ? requestAnimationFrame(tick) : 0;

    // Keep the same settling time on 60, 90, 120 and 144 Hz displays.
    if (moving && !body.classList.contains("is-hand-view") && !stageWorld.classList.contains("is-returning")) {{
      const ease=1-Math.exp(-dt/185);
      curPx += (targetPx - curPx) * ease;
      curPy += (targetPy - curPy) * ease;
      var tx = (-curPx * 13).toFixed(2);
      var ty = (-curPy * 7).toFixed(2);
      var zoom = "1.016";
      stageWorld.style.transform = "translate(calc(-50% + " + tx + "px), calc(-50% + " + ty + "px)) scale(" + zoom + ")";
    }}

    const flight=lastFrameMs?Math.min(1.5,(now-lastFrameMs)/40):dt/40;
    lastFrameMs = now;
    if (lit && dCtx) {{
      dCtx.clearRect(80, 320, 400, 340);
      for (var m = 0; m < dustMotes.length; m++) {{
        var dm = dustMotes[m];
        dm.x += (dm.vx + Math.sin(now * 0.0006 + dm.phase) * 0.06)*flight;
        dm.y += dm.vy*flight;
        if (dm.y < 340) dm.y = 650;
        if (dm.x < 90) dm.x = 460;
        if (dm.x > 470) dm.x = 100;
        const r=dm.r*2.4;
        dCtx.globalAlpha=dm.a*.9;
        dCtx.drawImage(mote,dm.x-r,dm.y-r,2*r,2*r);
      }}
      dCtx.globalAlpha=1;
    }}
  }}
  scheduleEffects();

  document.addEventListener("DOMContentLoaded", function () {{
    var api = body.getAttribute("data-stats-api");
    var stat = document.getElementById("studyStatText");
    if (!api || !window.DeepReadClock) return;
    window.DeepReadClock.start(api, "bookshelf", function (d) {{
      if (!stat) return;
      var parts = [];
      if (d.pageViews > 0) parts.push(d.pageViews.toLocaleString() + " 次到访");
      if (d.onlineNow > 0) parts.push(d.onlineNow + " 人在线");
      if (parts.length) stat.textContent = parts.join(" · ");
    }});
  }});
}})();
</script>
<script src="desk-chips.js"></script>
<script src="desk-whisky.js"></script>
<script src="study-detail.js"></script>
<script src="desk-dice.js"></script>
<script src="archive-art.js"></script>
<script src="desk-squeeze.js"></script>
<script src="desk-play.js"></script>
<script src="desk-locker.js"></script>
<script src="desk-keepsakes.js" defer></script>
<script src="study-whisper.js"></script>
<script src="study-actions.js"></script>
<script src="bookplate.js" defer></script>
<script src="nassau.js" defer></script>
<script src="evidence-share.js" defer></script>
</body>
</html>
"""
