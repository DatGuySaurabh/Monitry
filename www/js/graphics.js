(function (globalScope) {
  'use strict';
  var S = (globalScope.Monitry = globalScope.Monitry || {});

  var AVATAR_LABELS = {
    orb: 'Orb',
    waves: 'Waves',
    prism: 'Prism',
    leaf: 'Leaf',
    peak: 'Peak',
    grid: 'Grid',
    moon: 'Moon',
    sun: 'Sun',
    comet: 'Comet',
    lotus: 'Lotus',
    compass: 'Compass',
    hex: 'Hex',
    rings: 'Rings',
    flame: 'Spark',
    crown: 'Crown',
    bub: 'BUB',
    cat: 'Cat',
    fox: 'Fox',
    owl: 'Owl',
    whale: 'Whale',
    bear: 'Bear',
    dog: 'Dog',
    panda: 'Panda',
    bunny: 'Bunny',
    koala: 'Koala',
    frog: 'Frog',
    lion: 'Lion',
    deer: 'Deer',
    duck: 'Duck',
    planet: 'Saturn',
    cloud: 'Cloud',
    bolt: 'Bolt',
    gem: 'Gem',
    flower: 'Bloom',
    anchor: 'Anchor',
    music: 'Note',
    rocket: 'Rocket',
    coffee: 'Coffee',
    mountain: 'Alps',
    shield: 'Shield'
  };

  function renderAvatar(id, size) {
    var sz = size || 28;
    var key = id || 'bub';
    var inner = '';
    var bg = 'var(--card-2)';
    if (key === 'waves') {
      bg = 'linear-gradient(155deg, color-mix(in oklab, var(--acc) 16%, var(--card-2)), var(--card-2))';
      inner = '<path d="M3 19c4-5 8 5 12 0s8 5 14 0" stroke="var(--acc)" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M3 12.5c4-5 8 5 12 0s8 5 14 0" stroke="var(--ink)" stroke-opacity="0.52" stroke-width="1.8" fill="none" stroke-linecap="round"/>';
    } else if (key === 'prism') {
      bg = 'linear-gradient(160deg, color-mix(in oklab, var(--acc) 12%, var(--card-2)), var(--card-2))';
      inner = '<polygon points="16,5 26,24 6,24" fill="var(--acc)" fill-opacity="0.22" stroke="var(--acc)" stroke-width="2" stroke-linejoin="round"/><line x1="16" y1="5" x2="16" y2="24" stroke="var(--acc)" stroke-width="1.5"/>';
    } else if (key === 'leaf') {
      bg = 'linear-gradient(150deg, color-mix(in oklab, var(--in) 14%, var(--card-2)), var(--card-2))';
      inner = '<path d="M8 24C8 13 15 7 25 7c0 10-6 17-17 17z" fill="var(--acc)" fill-opacity="0.24" stroke="var(--acc)" stroke-width="2" stroke-linejoin="round"/><path d="M8 24L20 12" stroke="var(--acc)" stroke-width="1.6" stroke-linecap="round"/>';
    } else if (key === 'peak') {
      bg = 'linear-gradient(180deg, color-mix(in oklab, var(--acc) 15%, var(--card-2)), var(--card-2))';
      inner = '<circle cx="22.5" cy="9.5" r="2.2" fill="var(--warn)" fill-opacity="0.85"/><path d="M4 23l8-11 5 6 4-5 7 10z" fill="var(--acc)" fill-opacity="0.25" stroke="var(--acc)" stroke-width="2" stroke-linejoin="round"/>';
    } else if (key === 'grid') {
      inner = '<rect x="7" y="7" width="7.5" height="7.5" rx="2" fill="var(--acc)"/><rect x="17.5" y="7" width="7.5" height="7.5" rx="2" fill="var(--acc)" fill-opacity="0.35"/><rect x="7" y="17.5" width="7.5" height="7.5" rx="2" fill="var(--acc)" fill-opacity="0.35"/><rect x="17.5" y="17.5" width="7.5" height="7.5" rx="2" fill="var(--acc)" fill-opacity="0.72"/>';
    } else if (key === 'moon') {
      bg = 'linear-gradient(145deg, color-mix(in oklab, #3b5998 22%, var(--card-2)), var(--card-2))';
      inner = '<path d="M19.5 6.8a8.6 8.6 0 1 0 5.7 13.8 7 7 0 0 1-5.7-13.8z" fill="var(--acc)" fill-opacity="0.28" stroke="var(--acc)" stroke-width="1.9" stroke-linejoin="round"/><path d="M22 7.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" fill="var(--warn)"/>';
    } else if (key === 'sun') {
      bg = 'linear-gradient(145deg, color-mix(in oklab, var(--warn) 18%, var(--card-2)), var(--card-2))';
      inner = '<circle cx="16" cy="16" r="5.2" fill="var(--warn)" fill-opacity="0.35" stroke="var(--warn)" stroke-width="2"/><path d="M16 5.5v2.4M16 24.1v2.4M5.5 16h2.4M24.1 16h2.4M8.6 8.6l1.7 1.7M21.7 21.7l1.7 1.7M23.4 8.6l-1.7 1.7M10.3 21.7l-1.7 1.7" stroke="var(--warn)" stroke-width="1.9" stroke-linecap="round"/>';
    } else if (key === 'comet') {
      bg = 'linear-gradient(135deg, color-mix(in oklab, var(--acc) 18%, var(--card-2)), var(--card-2))';
      inner = '<path d="M7 25L18.5 13.5" stroke="var(--acc)" stroke-opacity="0.45" stroke-width="2.4" stroke-linecap="round"/><path d="M11 26L20.5 16.5" stroke="var(--acc)" stroke-opacity="0.28" stroke-width="1.6" stroke-linecap="round"/><circle cx="21" cy="11" r="4.5" fill="var(--acc)" fill-opacity="0.28" stroke="var(--acc)" stroke-width="1.9"/><circle cx="22" cy="10" r="1.4" fill="var(--warn)"/>';
    } else if (key === 'lotus') {
      bg = 'linear-gradient(160deg, color-mix(in oklab, var(--sp) 14%, var(--card-2)), var(--card-2))';
      inner = '<path d="M16 7c3 4 3.5 9.5 0 14.5-3.5-5-3-10.5 0-14.5z" fill="var(--acc)" fill-opacity="0.28" stroke="var(--acc)" stroke-width="1.7" stroke-linejoin="round"/><path d="M16 21.5c-4.5-1.5-8.5-5.2-8.5-9.5 3.6.5 6.8 3.2 8.5 9.5z" fill="var(--acc)" fill-opacity="0.16" stroke="var(--acc)" stroke-width="1.6" stroke-linejoin="round"/><path d="M16 21.5c4.5-1.5 8.5-5.2 8.5-9.5-3.6.5-6.8 3.2-8.5 9.5z" fill="var(--acc)" fill-opacity="0.16" stroke="var(--acc)" stroke-width="1.6" stroke-linejoin="round"/><path d="M9 24h14" stroke="var(--acc)" stroke-width="1.7" stroke-linecap="round"/>';
    } else if (key === 'compass') {
      bg = 'linear-gradient(155deg, color-mix(in oklab, var(--acc) 14%, var(--card-2)), var(--card-2))';
      inner = '<circle cx="16" cy="16" r="9.5" fill="none" stroke="var(--acc)" stroke-opacity="0.45" stroke-width="1.5"/><polygon points="16,7.5 19.2,16 16,24.5 12.8,16" fill="var(--acc)" fill-opacity="0.22" stroke="var(--acc)" stroke-width="1.7" stroke-linejoin="round"/><polygon points="16,7.5 18.6,15.5 16,16 13.4,15.5" fill="var(--acc)"/>';
    } else if (key === 'hex') {
      inner = '<polygon points="16,5 25.5,10.5 25.5,21.5 16,27 6.5,21.5 6.5,10.5" fill="var(--acc)" fill-opacity="0.16" stroke="var(--acc)" stroke-width="1.9" stroke-linejoin="round"/><polygon points="16,10 21.2,13 21.2,19 16,22 10.8,19 10.8,13" fill="var(--acc)" fill-opacity="0.32" stroke="var(--acc)" stroke-width="1.5" stroke-linejoin="round"/><circle cx="16" cy="16" r="2" fill="var(--acc)"/>';
    } else if (key === 'rings') {
      inner = '<circle cx="13" cy="16" r="6.8" fill="var(--acc)" fill-opacity="0.16" stroke="var(--acc)" stroke-width="1.9"/><circle cx="19" cy="16" r="6.8" fill="var(--warn)" fill-opacity="0.14" stroke="var(--ink)" stroke-opacity="0.6" stroke-width="1.8"/>';
    } else if (key === 'flame') {
      bg = 'linear-gradient(160deg, color-mix(in oklab, var(--sp) 14%, var(--card-2)), var(--card-2))';
      inner = '<path d="M16.5 5.5c2.2 4.2 6 6.8 6 12a6.5 6.5 0 1 1-13 0c0-3.2 1.8-5.6 3.2-7.3-.1 1.6.7 2.8 1.9 3.3-.6-2.8.1-5.6 1.9-8z" fill="var(--warn)" fill-opacity="0.28" stroke="var(--sp)" stroke-width="1.85" stroke-linejoin="round"/><path d="M16 14.5c1.5 2 2.5 3.1 2.5 4.8a2.5 2.5 0 0 1-5 0c0-1.4 1-2.8 2.5-4.8z" fill="var(--warn)" fill-opacity="0.7"/>';
    } else if (key === 'crown') {
      bg = 'linear-gradient(160deg, color-mix(in oklab, var(--warn) 16%, var(--card-2)), var(--card-2))';
      inner = '<path d="M6.5 22L8 10.5l5.2 4.8L16 8.5l2.8 6.8 5.2-4.8L25.5 22z" fill="var(--warn)" fill-opacity="0.28" stroke="var(--warn)" stroke-width="1.9" stroke-linejoin="round"/><line x1="7" y1="24.5" x2="25" y2="24.5" stroke="var(--acc)" stroke-width="2" stroke-linecap="round"/>';
    } else if (key === 'bub') {
      bg = 'linear-gradient(160deg, #6ee7e7 0%, #3ec4d4 100%)';
      inner = '<ellipse cx="12.5" cy="25.5" rx="3.4" ry="1.8" fill="#f6ba31" stroke="#192436" stroke-width="1.2"/><ellipse cx="19.5" cy="25.5" rx="3.4" ry="1.8" fill="#f6ba31" stroke="#192436" stroke-width="1.2"/><path d="M16 6.2c-1-1.6-2.5-1-2.3.5-4.2 1.2-6.5 5.4-6.2 10.8-.2 4 2.2 7.5 8.5 7.5s8.7-3.5 8.5-7.5c.3-5.4-2-9.6-6.2-10.8.2-1.5-1.3-2.1-2.3-.5z" fill="#2c3979" stroke="#192436" stroke-width="1.5" stroke-linejoin="round"/><path d="M9.7 15.2c0-3.4 2.4-5.2 4.6-4.7 1 .2 1.5 1 1.7 1.9.2-.9.7-1.7 1.7-1.9 2.2-.5 4.6 1.3 4.6 4.7 0 2-.8 2.9-1.4 3.5 1.1 1.6.9 4.8-1.4 5.8-.9.4-2.2.5-3.5.5s-2.6-.1-3.5-.5c-2.3-1-2.5-4.2-1.4-5.8-.6-.6-1.4-1.5-1.4-3.5z" fill="#f8fbff"/><circle cx="13" cy="14.6" r="1.2" fill="#192436"/><circle cx="19" cy="14.6" r="1.2" fill="#192436"/><ellipse cx="11.2" cy="16.8" rx="1.4" ry="0.8" fill="#f9a8d4" fill-opacity="0.72"/><ellipse cx="20.8" cy="16.8" rx="1.4" ry="0.8" fill="#f9a8d4" fill-opacity="0.72"/><path d="M14.2 16.4c.8-1.1 2.8-1.1 3.6 0-.8 1.4-2.8 1.4-3.6 0z" fill="#f6ba31" stroke="#192436" stroke-width="1.1" stroke-linejoin="round"/>';
    } else if (key === 'cat') {
      bg = 'linear-gradient(155deg, #fde68a 0%, #f5c6aa 100%)';
      inner = '<polygon points="7.5,14 9,6.5 14.2,11.2" fill="#334155" stroke="#1e293b" stroke-width="1.3" stroke-linejoin="round"/><polygon points="24.5,14 23,6.5 17.8,11.2" fill="#334155" stroke="#1e293b" stroke-width="1.3" stroke-linejoin="round"/><ellipse cx="16" cy="17.8" rx="8.6" ry="7.4" fill="#334155" stroke="#1e293b" stroke-width="1.4"/><polygon points="9.6,12.2 10.3,8.5 13,11.4" fill="#fda4af"/><polygon points="22.4,12.2 21.7,8.5 19,11.4" fill="#fda4af"/><circle cx="12.8" cy="17" r="1.35" fill="#fef9c3"/><circle cx="19.2" cy="17" r="1.35" fill="#fef9c3"/><path d="M14.8 19.6 16 20.8l1.2-1.2z" fill="#fda4af"/><path d="M7.5 18.6h2.8M21.7 18.6h2.8M8 20.8l2.5-.6M24 20.8l-2.5-.6" stroke="#e2e8f0" stroke-width="1.1" stroke-linecap="round"/>';
    } else if (key === 'fox') {
      bg = 'linear-gradient(160deg, #ffedd5 0%, #fed7aa 100%)';
      inner = '<polygon points="7.5,15.5 8.5,6.8 14,11.8 18,11.8 23.5,6.8 24.5,15.5 16,25.2" fill="#ea580c" stroke="#7c2d12" stroke-width="1.3" stroke-linejoin="round"/><polygon points="7.5,15.5 16,25.2 12.2,17.2" fill="#fff7ed"/><polygon points="24.5,15.5 16,25.2 19.8,17.2" fill="#fff7ed"/><circle cx="12.6" cy="15.8" r="1.2" fill="#1c1917"/><circle cx="19.4" cy="15.8" r="1.2" fill="#1c1917"/><circle cx="16" cy="23.6" r="1.4" fill="#1c1917"/>';
    } else if (key === 'owl') {
      bg = 'linear-gradient(160deg, #e0e7ff 0%, #c7d2fe 100%)';
      inner = '<path d="M9.5 13c0-3.2 2.4-6 6.5-6s6.5 2.8 6.5 6v6c0 3.6-2.8 6.5-6.5 6.5S9.5 22.6 9.5 19z" fill="#475569" stroke="#1e293b" stroke-width="1.4"/><polygon points="9.8,11.5 10.6,7.2 13.6,9.4" fill="#475569"/><polygon points="22.2,11.5 21.4,7.2 18.4,9.4" fill="#475569"/><circle cx="13" cy="14.2" r="2.8" fill="#fef9c3" stroke="#1e293b" stroke-width="1.2"/><circle cx="19" cy="14.2" r="2.8" fill="#fef9c3" stroke="#1e293b" stroke-width="1.2"/><circle cx="13" cy="14.2" r="1.2" fill="#0f172a"/><circle cx="19" cy="14.2" r="1.2" fill="#0f172a"/><polygon points="14.6,17.2 17.4,17.2 16,19.8" fill="#f59e0b"/>';
    } else if (key === 'whale') {
      bg = 'linear-gradient(160deg, #bae6fd 0%, #67e8f9 100%)';
      inner = '<path d="M6.5 18.5c0-4.2 3.8-7 9-7 3.6 0 6.8 1.5 8 4.4l2.3-2.6c1 1.7.8 4.1-.7 5.2-.9 3.6-4.5 5.8-9.2 5.8-5.4 0-9.4-2.2-9.4-5.8z" fill="#0369a1" stroke="#0c4a6e" stroke-width="1.3" stroke-linejoin="round"/><path d="M7.8 20.4c2.4 2.2 6.8 3.1 11.4 1.6-1.4 1.6-4.1 2.4-7 2.1-2-.2-3.6-1.5-4.4-3.7z" fill="#e0f2fe"/><circle cx="11.6" cy="17.2" r="1.15" fill="#ffffff"/><path d="M15.8 9.2c-1-1.7-2.8-1.6-3.1-.1M16.2 9.2c1-1.7 2.8-1.6 3.1-.1" stroke="#0369a1" stroke-width="1.3" stroke-linecap="round" fill="none"/>';
    } else if (key === 'bear') {
      bg = 'linear-gradient(160deg, #fef3c7 0%, #fde68a 100%)';
      inner = '<circle cx="10.2" cy="10.6" r="3.4" fill="#92400e" stroke="#451a03" stroke-width="1.2"/><circle cx="21.8" cy="10.6" r="3.4" fill="#92400e" stroke="#451a03" stroke-width="1.2"/><circle cx="10.2" cy="10.6" r="1.5" fill="#d97706"/><circle cx="21.8" cy="10.6" r="1.5" fill="#d97706"/><circle cx="16" cy="17.6" r="8.2" fill="#b45309" stroke="#451a03" stroke-width="1.3"/><ellipse cx="16" cy="20" rx="3.8" ry="2.8" fill="#fef3c7"/><circle cx="13" cy="15.8" r="1.15" fill="#1c1917"/><circle cx="19" cy="15.8" r="1.15" fill="#1c1917"/><ellipse cx="16" cy="19" rx="1.4" ry="1" fill="#451a03"/>';
    } else if (key === 'dog') {
      bg = 'linear-gradient(160deg, #fef3c7 0%, #fed7aa 100%)';
      inner = '<ellipse cx="8.6" cy="16.5" rx="2.8" ry="5.8" transform="rotate(14 8.6 16.5)" fill="#78350f" stroke="#451a03" stroke-width="1.2"/><ellipse cx="23.4" cy="16.5" rx="2.8" ry="5.8" transform="rotate(-14 23.4 16.5)" fill="#78350f" stroke="#451a03" stroke-width="1.2"/><circle cx="16" cy="16.8" r="7.8" fill="#d97706" stroke="#451a03" stroke-width="1.3"/><ellipse cx="16" cy="19.8" rx="4.2" ry="3.1" fill="#fef3c7"/><circle cx="13.1" cy="15.2" r="1.2" fill="#1c1917"/><circle cx="18.9" cy="15.2" r="1.2" fill="#1c1917"/><ellipse cx="16" cy="18.6" rx="1.6" ry="1.1" fill="#1c1917"/><path d="M14.7 20.8q1.3 1.2 2.6 0" stroke="#78350f" stroke-width="1.2" stroke-linecap="round" fill="none"/>';
    } else if (key === 'panda') {
      bg = 'linear-gradient(160deg, #dcfce7 0%, #bbf7d0 100%)';
      inner = '<circle cx="10.2" cy="10.4" r="3.3" fill="#1e293b"/><circle cx="21.8" cy="10.4" r="3.3" fill="#1e293b"/><circle cx="16" cy="17.2" r="8.2" fill="#ffffff" stroke="#1e293b" stroke-width="1.4"/><ellipse cx="12.6" cy="16.2" rx="2.5" ry="3" transform="rotate(16 12.6 16.2)" fill="#1e293b"/><ellipse cx="19.4" cy="16.2" rx="2.5" ry="3" transform="rotate(-16 19.4 16.2)" fill="#1e293b"/><circle cx="12.8" cy="15.8" r="0.9" fill="#ffffff"/><circle cx="19.2" cy="15.8" r="0.9" fill="#ffffff"/><ellipse cx="16" cy="19.3" rx="1.4" ry="1" fill="#1e293b"/><ellipse cx="10.4" cy="19.4" rx="1.5" ry="0.9" fill="#fda4af" fill-opacity="0.75"/><ellipse cx="21.6" cy="19.4" rx="1.5" ry="0.9" fill="#fda4af" fill-opacity="0.75"/>';
    } else if (key === 'bunny') {
      bg = 'linear-gradient(160deg, #fce7f3 0%, #fbcfe8 100%)';
      inner = '<ellipse cx="12.4" cy="10.2" rx="2.4" ry="6.2" fill="#f8fafc" stroke="#9d174d" stroke-width="1.2"/><ellipse cx="19.6" cy="10.2" rx="2.4" ry="6.2" fill="#f8fafc" stroke="#9d174d" stroke-width="1.2"/><ellipse cx="12.4" cy="10.6" rx="1.1" ry="4" fill="#f9a8d4"/><ellipse cx="19.6" cy="10.6" rx="1.1" ry="4" fill="#f9a8d4"/><ellipse cx="16" cy="19.2" rx="7.6" ry="6.6" fill="#ffffff" stroke="#9d174d" stroke-width="1.3"/><circle cx="13" cy="18.2" r="1.15" fill="#1e293b"/><circle cx="19" cy="18.2" r="1.15" fill="#1e293b"/><ellipse cx="16" cy="20.4" rx="1.2" ry="0.85" fill="#fb7185"/><ellipse cx="10.8" cy="20.2" rx="1.4" ry="0.8" fill="#f9a8d4" fill-opacity="0.8"/><ellipse cx="21.2" cy="20.2" rx="1.4" ry="0.8" fill="#f9a8d4" fill-opacity="0.8"/>';
    } else if (key === 'koala') {
      bg = 'linear-gradient(160deg, #e2e8f0 0%, #cbd5e1 100%)';
      inner = '<circle cx="8.8" cy="14" r="4.2" fill="#94a3b8" stroke="#334155" stroke-width="1.2"/><circle cx="23.2" cy="14" r="4.2" fill="#94a3b8" stroke="#334155" stroke-width="1.2"/><circle cx="8.8" cy="14" r="2.1" fill="#f1f5f9"/><circle cx="23.2" cy="14" r="2.1" fill="#f1f5f9"/><circle cx="16" cy="17.2" r="7.5" fill="#94a3b8" stroke="#334155" stroke-width="1.3"/><circle cx="12.8" cy="16.2" r="1.15" fill="#0f172a"/><circle cx="19.2" cy="16.2" r="1.15" fill="#0f172a"/><ellipse cx="16" cy="18.8" rx="1.9" ry="2.7" fill="#334155"/>';
    } else if (key === 'frog') {
      bg = 'linear-gradient(160deg, #d9f99d 0%, #bef264 100%)';
      inner = '<circle cx="11.2" cy="12" r="3.4" fill="#4ade80" stroke="#14532d" stroke-width="1.3"/><circle cx="20.8" cy="12" r="3.4" fill="#4ade80" stroke="#14532d" stroke-width="1.3"/><ellipse cx="16" cy="18.6" rx="8.6" ry="6.4" fill="#4ade80" stroke="#14532d" stroke-width="1.3"/><circle cx="11.2" cy="12" r="1.6" fill="#ffffff"/><circle cx="20.8" cy="12" r="1.6" fill="#ffffff"/><circle cx="11.2" cy="12" r="0.85" fill="#0f172a"/><circle cx="20.8" cy="12" r="0.85" fill="#0f172a"/><path d="M12.2 19.6q3.8 2.8 7.6 0" stroke="#14532d" stroke-width="1.4" stroke-linecap="round" fill="none"/><ellipse cx="10" cy="18.4" rx="1.4" ry="0.85" fill="#fda4af" fill-opacity="0.75"/><ellipse cx="22" cy="18.4" rx="1.4" ry="0.85" fill="#fda4af" fill-opacity="0.75"/>';
    } else if (key === 'lion') {
      bg = 'linear-gradient(160deg, #fef08a 0%, #fde047 100%)';
      inner = '<circle cx="16" cy="16.5" r="10" fill="#b45309" stroke="#78350f" stroke-width="1.3" stroke-dasharray="3 1.4"/><circle cx="16" cy="16.8" r="6.8" fill="#fbbf24" stroke="#78350f" stroke-width="1.2"/><circle cx="13.5" cy="15.6" r="1.15" fill="#1c1917"/><circle cx="18.5" cy="15.6" r="1.15" fill="#1c1917"/><polygon points="14.7,18.2 17.3,18.2 16,19.8" fill="#78350f"/><path d="M14.2 20.8q1.8 1.2 3.6 0" stroke="#78350f" stroke-width="1.2" stroke-linecap="round" fill="none"/>';
    } else if (key === 'deer') {
      bg = 'linear-gradient(160deg, #ecfccb 0%, #d9f99d 100%)';
      inner = '<path d="M11.5 11L9 5.5M10.2 8.2l-2.7.2M20.5 11L23 5.5M21.8 8.2l2.7.2" stroke="#78350f" stroke-width="1.6" stroke-linecap="round"/><ellipse cx="16" cy="18" rx="7.2" ry="7" fill="#d97706" stroke="#78350f" stroke-width="1.3"/><ellipse cx="16" cy="20.6" rx="3.4" ry="2.6" fill="#fef3c7"/><circle cx="13.2" cy="16.6" r="1.15" fill="#1c1917"/><circle cx="18.8" cy="16.6" r="1.15" fill="#1c1917"/><ellipse cx="16" cy="19.6" rx="1.4" ry="1" fill="#451a03"/>';
    } else if (key === 'duck') {
      bg = 'linear-gradient(160deg, #e0f2fe 0%, #bae6fd 100%)';
      inner = '<circle cx="16" cy="17.2" r="8" fill="#fde047" stroke="#a16207" stroke-width="1.3"/><path d="M15 9.4c.4-1.8 1.8-2.2 2.4-.8" stroke="#a16207" stroke-width="1.3" stroke-linecap="round" fill="none"/><circle cx="13.1" cy="15.8" r="1.2" fill="#1c1917"/><circle cx="18.9" cy="15.8" r="1.2" fill="#1c1917"/><ellipse cx="16" cy="19" rx="3.2" ry="1.7" fill="#fb923c" stroke="#9a3412" stroke-width="1.1"/>';
    } else if (key === 'rocket') {
      bg = 'linear-gradient(155deg, #0f172a 0%, #1e293b 100%)';
      inner = '<path d="M16 5.5c3.6 3.6 4.8 8.4 4.2 13.5h-8.4c-.6-5.1.6-9.9 4.2-13.5z" fill="#f8fafc" stroke="#38bdf8" stroke-width="1.4" stroke-linejoin="round"/><circle cx="16" cy="13.2" r="2.1" fill="#38bdf8"/><path d="M11.8 16.5L8.5 20.5h3.5M20.2 16.5l3.3 4h-3.5" fill="#fb7185"/><path d="M14.2 19.5L16 25.5l1.8-6z" fill="#fbbf24"/>';
    } else if (key === 'coffee') {
      bg = 'linear-gradient(160deg, #fef3c7 0%, #fde68a 100%)';
      inner = '<path d="M8.5 13h11v6.2a4.8 4.8 0 0 1-4.8 4.8h-1.4a4.8 4.8 0 0 1-4.8-4.8z" fill="#ffffff" stroke="#78350f" stroke-width="1.6" stroke-linejoin="round"/><path d="M19.5 14.5h2a2.2 2.2 0 0 1 0 4.4h-2" fill="none" stroke="#78350f" stroke-width="1.6"/><path d="M11.5 8.2c0 1.2 1 1.5 1 2.6M15.5 7.4c0 1.2 1 1.5 1 2.6" stroke="#b45309" stroke-width="1.5" stroke-linecap="round" fill="none"/>';
    } else if (key === 'mountain') {
      bg = 'linear-gradient(160deg, #dbeafe 0%, #e0f2fe 100%)';
      inner = '<polygon points="4.5,24 13,10 21.5,24" fill="#3b82f6" stroke="#1e3a8a" stroke-width="1.3" stroke-linejoin="round"/><polygon points="14.5,24 21,13.5 27.5,24" fill="#60a5fa" stroke="#1e3a8a" stroke-width="1.3" stroke-linejoin="round"/><polygon points="13,10 10.2,14.6 13,13.6 15.8,14.6" fill="#ffffff"/>';
    } else if (key === 'shield') {
      bg = 'linear-gradient(155deg, color-mix(in oklab, var(--acc) 22%, var(--card-2)), var(--card-2))';
      inner = '<path d="M16 6l8 3.2v5.8c0 5-3.4 8.7-8 10.4-4.6-1.7-8-5.4-8-10.4V9.2z" fill="var(--acc)" fill-opacity="0.24" stroke="var(--acc)" stroke-width="1.9" stroke-linejoin="round"/><path d="M12.6 15.8l2.2 2.2 4.6-4.8" fill="none" stroke="var(--acc)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>';
    } else if (key === 'planet') {
      bg = 'linear-gradient(155deg, #1e1b4b 0%, #312e81 100%)';
      inner = '<ellipse cx="16" cy="16.5" rx="11.5" ry="3.8" fill="none" stroke="#fde68a" stroke-opacity="0.72" stroke-width="1.9" transform="rotate(-18 16 16.5)"/><circle cx="16" cy="16" r="6.4" fill="#f59e0b" stroke="#fef3c7" stroke-width="1.2"/><path d="M5.2 19.6a11.5 3.8 -18 0 0 21.6-6.2" fill="none" stroke="#fde68a" stroke-width="2" stroke-linecap="round"/><circle cx="8.5" cy="8.5" r="1" fill="#ffffff"/>';
    } else if (key === 'cloud') {
      bg = 'linear-gradient(160deg, #dbeafe 0%, #bfdbfe 100%)';
      inner = '<path d="M9.5 19.8h13a4 4 0 0 0 .5-7.9A5.5 5.5 0 0 0 12.2 11a4.2 4.2 0 0 0-2.7 8.8z" fill="#f8fafc" stroke="#3b82f6" stroke-width="1.6" stroke-linejoin="round"/><path d="M12.5 23l-.8 2M16.5 23l-.8 2M20.5 23l-.8 2" stroke="#2563eb" stroke-width="1.6" stroke-linecap="round"/>';
    } else if (key === 'bolt') {
      bg = 'linear-gradient(155deg, #18181b 0%, #27272a 100%)';
      inner = '<polygon points="17.8,5.2 8.5,17.2 15.2,17.2 13.8,26.8 23.5,14.2 16.8,14.2" fill="#facc15" stroke="#fef08a" stroke-width="1.2" stroke-linejoin="round"/>';
    } else if (key === 'gem') {
      bg = 'linear-gradient(155deg, color-mix(in oklab, var(--acc) 18%, #0f172a), #1e293b)';
      inner = '<polygon points="11,8 21,8 25.5,14 16,25 6.5,14" fill="#38bdf8" fill-opacity="0.34" stroke="#7dd3fc" stroke-width="1.6" stroke-linejoin="round"/><path d="M6.5 14h19M11 8l1.6 6L16 25l3.4-11L21 8" stroke="#bae6fd" stroke-opacity="0.72" stroke-width="1.2" stroke-linejoin="round" fill="none"/>';
    } else if (key === 'flower') {
      bg = 'linear-gradient(160deg, #fce7f3 0%, #fbcfe8 100%)';
      inner = '<circle cx="16" cy="10.2" r="3.8" fill="#fb7185"/><circle cx="21.5" cy="14.2" r="3.8" fill="#f472b6"/><circle cx="19.4" cy="20.6" r="3.8" fill="#fb7185"/><circle cx="12.6" cy="20.6" r="3.8" fill="#f472b6"/><circle cx="10.5" cy="14.2" r="3.8" fill="#fb7185"/><circle cx="16" cy="16" r="3.2" fill="#fde047" stroke="#f59e0b" stroke-width="1"/>';
    } else if (key === 'anchor') {
      bg = 'linear-gradient(160deg, #ecfeff 0%, #cffafe 100%)';
      inner = '<circle cx="16" cy="8.5" r="2.4" fill="none" stroke="#0f766e" stroke-width="2"/><path d="M16 10.9V24M11.5 14h9M9 19c0 3.8 3.2 6 7 6s7-2.2 7-6" stroke="#0f766e" stroke-width="2" stroke-linecap="round" fill="none"/>';
    } else if (key === 'music') {
      bg = 'linear-gradient(155deg, #ede9fe 0%, #ddd6fe 100%)';
      inner = '<path d="M13 21.5V9.5l10-2.5v12" stroke="#6d28d9" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="10.5" cy="21.5" r="2.8" fill="#7c3aed"/><circle cx="20.5" cy="19" r="2.8" fill="#7c3aed"/>';
    } else {
      bg = 'linear-gradient(145deg, color-mix(in oklab, var(--acc) 14%, var(--card-2)), var(--card-2))';
      inner = '<circle cx="16" cy="16" r="8" fill="var(--acc)" fill-opacity="0.22" stroke="var(--acc)" stroke-width="2"/><circle cx="19" cy="13" r="3" fill="var(--acc)"/>';
    }
    return '<svg width="' + sz + '" height="' + sz + '" viewBox="0 0 32 32" aria-hidden="true" style="border-radius:26%;border:1px solid var(--line-strong);background:' + bg + ';flex:none">' + inner + '</svg>';
  }

  function renderBudgetRing(pct, barColor, size) {
    var sz = size || 58;
    var r = 23;
    var c = 2 * Math.PI * r;
    var clamped = Math.max(0, Math.min(100, pct));
    var offset = c - (clamped / 100) * c;
    return '<svg width="' + sz + '" height="' + sz + '" viewBox="0 0 58 58" role="img" aria-label="Budget used ' + pct + '%">' +
      '<circle cx="29" cy="29" r="' + r + '" fill="none" stroke="var(--card-2)" stroke-width="6"/>' +
      '<circle cx="29" cy="29" r="' + r + '" fill="none" stroke="' + barColor + '" stroke-width="6" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + offset.toFixed(1) + '" transform="rotate(-90 29 29)"/>' +
      '<text x="29" y="33" font-size="12" font-weight="800" text-anchor="middle" style="fill:var(--ink)">' + pct + '%</text>' +
      '</svg>';
  }

  function renderEmptyArt(kind) {
    var art = '';
    if (kind === 'search') {
      art = '<circle cx="34" cy="34" r="16" stroke="var(--acc)" stroke-width="2.2" fill="var(--acc)" fill-opacity="0.08"/><path d="m46 46 12 12" stroke="var(--acc)" stroke-width="2.5" stroke-linecap="round"/><path d="M28 34h12" stroke="var(--mut)" stroke-width="2" stroke-linecap="round"/>';
    } else if (kind === 'insights') {
      art = '<rect x="14" y="34" width="10" height="22" rx="3" fill="var(--acc)" fill-opacity="0.25" stroke="var(--acc)" stroke-width="1.8"/><rect x="30" y="22" width="10" height="34" rx="3" fill="var(--acc)" fill-opacity="0.4" stroke="var(--acc)" stroke-width="1.8"/><rect x="46" y="14" width="10" height="42" rx="3" fill="var(--acc)" fill-opacity="0.18" stroke="var(--acc)" stroke-width="1.8"/>';
    } else {
      art = '<rect x="14" y="16" width="44" height="38" rx="8" fill="var(--acc)" fill-opacity="0.1" stroke="var(--acc)" stroke-width="2"/><path d="M14 27h44" stroke="var(--acc)" stroke-width="2"/><circle cx="46" cy="38" r="4" fill="var(--acc)"/><path d="M23 36h12M23 43h8" stroke="var(--mut)" stroke-width="2" stroke-linecap="round"/>';
    }
    return '<svg width="72" height="72" viewBox="0 0 72 72" fill="none" aria-hidden="true">' + art + '</svg>';
  }

  function renderMoneyPotSVG(opts) {
    var o = opts || {};
    var sz = o.size || 88;
    var fillPct = Math.max(14, Math.min(94, Number(o.fillPct) || 52));
    var fillY = Math.round(104 - (fillPct / 100) * 58);
    var anim = o.anim || '';
    var expanded = Boolean(o.expanded);
    var isNeg = Boolean(o.negative);
    var esc = S.STORE ? S.STORE.esc : function (v) {
      return String(v || '').replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    };
    var sym = esc(o.currency || '₹');
    var clipId = 'pot-belly-clip' + (o.idSuffix ? '-' + String(o.idSuffix).replace(/[^a-zA-Z0-9_-]/g, '') : '');
    var hasBub = anim === 'in' || anim === 'out';
    var viewBox = hasBub ? '-4 -34 132 152' : '0 0 120 120';
    var potCls = 'pot-svg' + (anim ? ' pot-anim-' + anim : '') + (expanded ? ' is-open' : '');
    var bellyPath = 'M44 38 C44 43 24 50 24 75 C24 98 38 108 60 108 C82 108 96 98 96 75 C96 50 76 43 76 38 Z';

    // Build realistic 3D metallic coin layers stacked up to fillY
    var coinRows = [
      { y: 103, xs: [38, 52, 67, 81] },
      { y: 97, xs: [32, 46, 60, 74, 88] },
      { y: 91, xs: [36, 50, 64, 78] },
      { y: 85, xs: [30, 44, 58, 72, 86] },
      { y: 79, xs: [35, 49, 63, 77] },
      { y: 73, xs: [31, 45, 59, 73, 86] },
      { y: 67, xs: [37, 51, 65, 79] },
      { y: 61, xs: [34, 48, 62, 76, 87] },
      { y: 55, xs: [40, 54, 68, 80] },
      { y: 49, xs: [45, 58, 71] }
    ];
    var coinPalette = isNeg
      ? ['#fb7185', '#e11d48', '#fda4af', '#9f1239']
      : ['#fbbf24', '#f59e0b', '#fde68a', '#b45309'];
    var coinsHTML = '';
    var topCoinY = 103;
    coinRows.forEach(function (row, rIdx) {
      if (row.y < fillY) return;
      if (row.y < topCoinY) topCoinY = row.y;
      row.xs.forEach(function (cx, cIdx) {
        var face = (rIdx + cIdx) % 2 === 0 ? coinPalette[0] : coinPalette[1];
        var rim = coinPalette[2];
        var edge = coinPalette[3];
        coinsHTML += '<g class="pot-pile-coin">' +
          '<ellipse cx="' + cx + '" cy="' + (row.y + 2.3) + '" rx="7.6" ry="3.3" fill="' + edge + '"/>' +
          '<ellipse cx="' + cx + '" cy="' + row.y + '" rx="7.6" ry="3.3" fill="' + face + '" stroke="' + edge + '" stroke-width="0.9"/>' +
          '<ellipse cx="' + cx + '" cy="' + (row.y - 0.3) + '" rx="5.1" ry="1.9" fill="none" stroke="' + rim + '" stroke-opacity="0.72" stroke-width="0.8"/>' +
          '</g>';
      });
    });

    function renderPotBubActor(moodKey) {
      var isIn = moodKey === 'in';
      var eyes = isIn
        ? '<path d="M40 43 Q44.5 38 49 43" stroke="#192436" stroke-width="3.2" stroke-linecap="round" fill="none"/>' +
          '<path d="M61 43 Q65.5 38 70 43" stroke="#192436" stroke-width="3.2" stroke-linecap="round" fill="none"/>' +
          '<ellipse cx="38" cy="49" rx="4.4" ry="2.5" fill="#f9a8d4" fill-opacity="0.72"/>' +
          '<ellipse cx="72" cy="49" rx="4.4" ry="2.5" fill="#f9a8d4" fill-opacity="0.72"/>'
        : '<ellipse cx="45" cy="42" rx="3.4" ry="4" fill="#192436"/>' +
          '<circle cx="46.2" cy="40.6" r="1.2" fill="#ffffff"/>' +
          '<ellipse cx="65" cy="42" rx="3.4" ry="4" fill="#192436"/>' +
          '<circle cx="66.2" cy="40.6" r="1.2" fill="#ffffff"/>' +
          '<ellipse cx="38.5" cy="49" rx="4" ry="2.2" fill="#f9a8d4" fill-opacity="0.5"/>' +
          '<ellipse cx="71.5" cy="49" rx="4" ry="2.2" fill="#f9a8d4" fill-opacity="0.5"/>';

      return '<g class="pot-bub-actor">' +
        // Standing BUB tucked right behind top-right of the pot rim
        '<g transform="translate(46 -26) scale(0.56)">' +
        '<ellipse cx="43" cy="93" rx="10" ry="5.5" fill="#f6ba31" stroke="#192436" stroke-width="2.8"/>' +
        '<ellipse cx="67" cy="93" rx="10" ry="5.5" fill="#f6ba31" stroke="#192436" stroke-width="2.8"/>' +
        '<path d="M80 56 C89 62 92 74 87 80 C83 84 77 78 74 68 Z" fill="#25316b" stroke="#192436" stroke-width="3" stroke-linejoin="round"/>' +
        '<g class="pot-bub-flipper">' +
        '<path d="M29 55 C16 49 7 55 4 64 C2 70 11 72 22 66 Z" fill="#25316b" stroke="#192436" stroke-width="3" stroke-linejoin="round"/>' +
        '</g>' +
        '<path d="M55 18 C51 11 46 13 46 19 C43 15 39 17 41 22 C31 27 26 39 27 53 C25 65 25 78 32 86 C39 92 47 93 55 93 C63 93 71 92 78 86 C85 78 85 65 83 53 C84 39 79 27 68 22 C65 19 60 18 55 18 Z" fill="#2c3979" stroke="#192436" stroke-width="3.2" stroke-linejoin="round"/>' +
        '<path d="M35 30 C41 23 50 21 58 22 C50 24 41 28 36 35 Z" fill="#5264b8" fill-opacity="0.72"/>' +
        '<path d="M34 45 C33 32 41 26 49 28 C52.5 29 54 32 55 36 C56 32 57.5 29 61 28 C69 26 77 32 76 45 C75.5 51 73 54 71 57 C76 64 76 77 69 84 C65 88 60 89 55 89 C50 89 45 88 41 84 C34 77 34 64 39 57 C37 54 34.5 51 34 45 Z" fill="#f8fbff" stroke="#192436" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<path d="M39 76 C42 84 48 88 55 88 C62 88 68 84 71 76 C66 81 61 83 55 83 C49 83 44 81 39 76 Z" fill="#dce6f4"/>' +
        eyes +
        '<path d="M50 48 C52 44.5 58 44.5 60 48 C58 52.2 52 52.2 50 48 Z" fill="#f6ba31" stroke="#192436" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<path d="M51.5 48.3 H58.5" stroke="#192436" stroke-width="1.3" stroke-linecap="round"/>' +
        '</g></g>';
    }

    var bubInHTML = anim === 'in'
      ? '<g class="pot-bub pot-bub-in">' + renderPotBubActor('in') + '</g>' +
        '<g class="pot-hand-coin pot-hand-coin-in">' +
        '<circle cx="56" cy="18" r="8.5" fill="#fbbf24" stroke="#92400e" stroke-width="1.8"/>' +
        '<circle cx="56" cy="18" r="5.8" fill="none" stroke="#fef3c7" stroke-width="1"/>' +
        '<text x="56" y="21.5" text-anchor="middle" font-size="10" font-weight="800" fill="#78350f">' + sym + '</text>' +
        '</g>'
      : '';

    var bubOutHTML = anim === 'out'
      ? '<g class="pot-bub pot-bub-out">' + renderPotBubActor('out') +
        '<g class="pot-hand-grab-coin">' +
        '<circle cx="54" cy="19" r="8.2" fill="#fb7185" stroke="#881337" stroke-width="1.8"/>' +
        '<circle cx="54" cy="19" r="5.5" fill="none" stroke="#ffe4e6" stroke-width="1"/>' +
        '<text x="54" y="22.5" text-anchor="middle" font-size="9.5" font-weight="800" fill="#ffffff">' + sym + '</text>' +
        '</g></g>'
      : '';

    return '<svg class="' + potCls + '" width="' + sz + '" height="' + sz + '" viewBox="' + viewBox + '" fill="none" aria-hidden="true">' +
      '<defs>' +
      '<clipPath id="' + clipId + '"><path d="' + bellyPath + '"/></clipPath>' +
      '</defs>' +
      bubInHTML +
      bubOutHTML +
      '<ellipse cx="60" cy="112" rx="30" ry="4.5" fill="var(--hard-shadow)"/>' +
      '<path d="' + bellyPath + '" fill="var(--card-2)"/>' +
      '<g clip-path="url(#' + clipId + ')">' +
      '<g class="pot-coin-pile">' + coinsHTML + '</g>' +
      '<path d="' + bellyPath + '" fill="var(--card)" fill-opacity="0.16"/>' +
      '<path class="pot-coin-glint" d="M52 ' + Math.max(46, topCoinY - 5) + ' l1.4 3.2 3.2 1.4 -3.2 1.4 -1.4 3.2 -1.4-3.2 -3.2-1.4 3.2-1.4z" fill="#fef3c7"/>' +
      '</g>' +
      '<path d="' + bellyPath + '" stroke="var(--ink)" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M33 66 C31 76 34 88 40 95" stroke="#ffffff" stroke-opacity="0.58" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="M86 64 C88 73 86 82 82 89" stroke="#ffffff" stroke-opacity="0.28" stroke-width="1.6" stroke-linecap="round"/>' +
      '<rect x="38" y="30" width="44" height="8.5" rx="4.25" fill="var(--card)" stroke="var(--ink)" stroke-width="2.4"/>' +
      '<ellipse class="pot-mouth-ring" cx="60" cy="34" rx="14" ry="2.6" stroke="var(--warn)" stroke-width="1.6" stroke-opacity="0"/>' +
      '<circle cx="60" cy="79" r="11" fill="var(--card)" fill-opacity="0.82" stroke="var(--ink)" stroke-width="1.5"/>' +
      '<text x="60" y="84" text-anchor="middle" font-size="14" font-weight="800" fill="var(--ink)" style="font-family:var(--font-display)">' + sym + '</text>' +
      '<g class="pot-coin pot-coin-ambient-in">' +
      '<circle cx="44" cy="14" r="7.5" fill="var(--in)" stroke="var(--ink)" stroke-width="1.6"/>' +
      '<text x="44" y="17.5" text-anchor="middle" font-size="9" font-weight="800" fill="var(--onacc)">' + sym + '</text>' +
      '</g>' +
      '<g class="pot-coin pot-coin-ambient-out">' +
      '<circle cx="76" cy="26" r="7" fill="var(--sp)" stroke="var(--ink)" stroke-width="1.6"/>' +
      '<text x="76" y="29" text-anchor="middle" font-size="9" font-weight="800" fill="var(--onacc)">' + sym + '</text>' +
      '</g>' +
      (anim === 'in'
        ? '<g class="pot-burst pot-burst-in-1"><circle cx="50" cy="8" r="8" fill="#fbbf24" stroke="#92400e" stroke-width="1.6"/><text x="50" y="11.5" text-anchor="middle" font-size="9.5" font-weight="800" fill="#78350f">' + sym + '</text></g>' +
          '<g class="pot-burst pot-burst-in-2"><circle cx="61" cy="4" r="8.5" fill="var(--in)" stroke="var(--ink)" stroke-width="1.6"/><text x="61" y="7.5" text-anchor="middle" font-size="10" font-weight="800" fill="var(--onacc)">' + sym + '</text></g>' +
          '<g class="pot-burst pot-burst-in-3"><circle cx="71" cy="10" r="7.5" fill="#fde68a" stroke="#92400e" stroke-width="1.6"/><text x="71" y="13" text-anchor="middle" font-size="9" font-weight="800" fill="#78350f">' + sym + '</text></g>'
        : '') +
      (anim === 'out'
        ? '<g class="pot-burst pot-burst-out-1"><circle cx="50" cy="30" r="7.5" fill="var(--sp)" stroke="var(--ink)" stroke-width="1.6"/><text x="50" y="33" text-anchor="middle" font-size="9" font-weight="800" fill="var(--onacc)">' + sym + '</text></g>' +
          '<g class="pot-burst pot-burst-out-2"><circle cx="61" cy="27" r="8.2" fill="#fbbf24" stroke="#92400e" stroke-width="1.6"/><text x="61" y="30.5" text-anchor="middle" font-size="9.5" font-weight="800" fill="#78350f">' + sym + '</text></g>' +
          '<g class="pot-burst pot-burst-out-3"><circle cx="71" cy="31" r="7.2" fill="var(--sp)" stroke="var(--ink)" stroke-width="1.6"/><text x="71" y="34" text-anchor="middle" font-size="8.5" font-weight="800" fill="var(--onacc)">' + sym + '</text></g>'
        : '') +
      '</svg>';
  }

  function renderPotFlowGauge(savRate, hasIncome, hasExpense) {
    var sz = 66;
    var r = 25;
    var c = 2 * Math.PI * r;
    var pct = savRate !== null ? Math.max(0, Math.min(100, savRate)) : (hasIncome ? 100 : 0);
    var offset = c - (pct / 100) * c;
    var ringColor = savRate !== null && savRate < 0 ? 'var(--sp)' : (!hasIncome && hasExpense ? 'var(--sp)' : 'var(--in)');
    var centerTxt = savRate !== null ? (savRate + '%') : (hasExpense ? '−' : '0%');
    var subLbl = savRate !== null ? (savRate >= 0 ? 'saved' : 'over') : (hasExpense ? 'out' : 'idle');

    return '<svg class="pot-gauge-svg" width="' + sz + '" height="' + sz + '" viewBox="0 0 66 66" role="img" aria-label="Savings rate ' + centerTxt + '">' +
      '<circle cx="33" cy="33" r="' + r + '" fill="none" stroke="var(--card)" stroke-width="6"/>' +
      '<circle cx="33" cy="33" r="' + r + '" fill="none" stroke="' + ringColor + '" stroke-width="6" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + offset.toFixed(1) + '" transform="rotate(-90 33 33)"/>' +
      '<text x="33" y="32" font-size="13" font-weight="800" text-anchor="middle" style="fill:var(--ink);font-family:var(--font-display)">' + centerTxt + '</text>' +
      '<text x="33" y="43" font-size="8.5" font-weight="700" text-anchor="middle" style="fill:var(--mut);text-transform:uppercase;letter-spacing:0.04em">' + subLbl + '</text>' +
      '</svg>';
  }

  function renderBankVaultSVG(opts) {
    var o = opts || {};
    var sz = o.size || 104;
    var fillPct = Math.max(16, Math.min(90, Number(o.fillPct) || 65));
    var fillY = Math.round(98 - (fillPct / 100) * 52);
    var isNeg = Boolean(o.negative);
    var spinning = Boolean(o.spin);
    var esc = S.STORE ? S.STORE.esc : function (v) { return String(v || ''); };
    var sym = esc(o.currency || '₹');
    var fillCol = isNeg ? 'var(--sp)' : 'var(--in)';
    var cls = 'vault-svg' + (spinning ? ' is-spinning' : '');

    return '<svg class="' + cls + '" width="' + sz + '" height="' + sz + '" viewBox="0 0 130 130" fill="none" aria-hidden="true">' +
      '<defs>' +
      '<clipPath id="vault-win-clip"><rect x="24" y="34" width="82" height="68" rx="10"/></clipPath>' +
      '</defs>' +
      '<ellipse cx="65" cy="118" rx="42" ry="5.5" fill="var(--hard-shadow)"/>' +
      '<rect x="30" y="108" width="12" height="7" rx="3" fill="var(--ink)"/>' +
      '<rect x="88" y="108" width="12" height="7" rx="3" fill="var(--ink)"/>' +
      '<rect x="16" y="22" width="98" height="88" rx="16" fill="var(--card-2)" stroke="var(--ink)" stroke-width="2.6"/>' +
      '<rect x="24" y="34" width="82" height="68" rx="10" fill="var(--card)" stroke="var(--ink)" stroke-width="2"/>' +
      '<g clip-path="url(#vault-win-clip)">' +
      '<g class="vault-liquid-shift">' +
      '<path d="M-10 ' + (fillY + 2) + ' Q 25 ' + (fillY - 5) + ' 60 ' + (fillY + 2) + ' T 140 ' + (fillY + 2) + ' V 106 H -10 Z" fill="' + fillCol + '" fill-opacity="0.24"/>' +
      '<path d="M-10 ' + fillY + ' Q 30 ' + (fillY + 6) + ' 70 ' + fillY + ' T 150 ' + fillY + ' V 106 H -10 Z" fill="' + fillCol + '" fill-opacity="0.45"/>' +
      '</g>' +
      '<rect x="30" y="88" width="22" height="9" rx="2.5" fill="var(--warn)" fill-opacity="0.72" stroke="var(--ink)" stroke-opacity="0.35" stroke-width="1.2"/>' +
      '<rect x="34" y="80" width="22" height="8" rx="2.5" fill="var(--warn)" fill-opacity="0.88" stroke="var(--ink)" stroke-opacity="0.35" stroke-width="1.2"/>' +
      '<ellipse cx="86" cy="94" rx="11" ry="4" fill="var(--warn)" fill-opacity="0.78" stroke="var(--ink)" stroke-opacity="0.3" stroke-width="1.1"/>' +
      '<ellipse cx="86" cy="88" rx="11" ry="4" fill="var(--warn)" fill-opacity="0.9" stroke="var(--ink)" stroke-opacity="0.3" stroke-width="1.1"/>' +
      '</g>' +
      '<rect x="12" y="42" width="7" height="14" rx="3" fill="var(--acc)" stroke="var(--ink)" stroke-width="1.8"/>' +
      '<rect x="12" y="76" width="7" height="14" rx="3" fill="var(--acc)" stroke="var(--ink)" stroke-width="1.8"/>' +
      '<rect x="103" y="46" width="7" height="7" rx="2" fill="var(--ink)"/>' +
      '<rect x="103" y="64" width="7" height="7" rx="2" fill="var(--ink)"/>' +
      '<rect x="103" y="82" width="7" height="7" rx="2" fill="var(--ink)"/>' +
      '<circle cx="65" cy="28" r="3" fill="' + fillCol + '"/>' +
      '<g class="vault-dial">' +
      '<circle cx="65" cy="66" r="20" fill="var(--card)" stroke="var(--ink)" stroke-width="2.3"/>' +
      '<circle cx="65" cy="66" r="14" stroke="var(--acc)" stroke-opacity="0.55" stroke-width="1.6" stroke-dasharray="4 3"/>' +
      '<path d="M65 48v8M65 76v8M47 66h8M75 66h8" stroke="var(--ink)" stroke-width="2.2" stroke-linecap="round"/>' +
      '<circle cx="65" cy="66" r="8.5" fill="var(--acc)" stroke="var(--ink)" stroke-width="1.8"/>' +
      '<text x="65" y="70" text-anchor="middle" font-size="11" font-weight="800" fill="var(--onacc)" style="font-family:var(--font-display)">' + sym + '</text>' +
      '</g>' +
      '<g class="vault-sparkle">' +
      '<path d="M95 41l1.5 3.5L100 46l-3.5 1.5L95 51l-1.5-3.5L90 46l3.5-1.5z" fill="var(--warn)"/>' +
      '</g>' +
      '</svg>';
  }

  function renderAccountCardArt(accType, currency) {
    var art = '';
    var cur = currency || '₹';
    var esc = S.STORE ? S.STORE.esc : function (v) { return String(v || ''); };
    var curSym = esc(cur);
    var curSeal = '<g class="bank-cur-seal">' +
      '<circle cx="242" cy="110" r="28" fill="currentColor" fill-opacity="0.1" stroke="currentColor" stroke-opacity="0.26" stroke-width="1.6"/>' +
      '<circle cx="242" cy="110" r="21" stroke="currentColor" stroke-opacity="0.22" stroke-width="1.2" stroke-dasharray="3 3"/>' +
      '<text x="242" y="119" text-anchor="middle" font-size="26" font-weight="800" fill="currentColor" fill-opacity="0.26" style="font-family:var(--font-display)">' + curSym + '</text>' +
      '</g>';

    var curMotif = cur === '$'
      ? '<text x="36" y="138" font-size="16" font-weight="800" fill="currentColor" fill-opacity="0.14" style="font-family:var(--font-display)">$</text>' +
        '<path d="M18 28h34M18 35h22" stroke="currentColor" stroke-opacity="0.18" stroke-width="1.5" stroke-linecap="round"/>'
      : cur === '€'
      ? '<circle cx="176" cy="44" r="22" stroke="currentColor" stroke-opacity="0.18" stroke-width="1.4" stroke-dasharray="2 6"/>' +
        '<text x="36" y="138" font-size="16" font-weight="800" fill="currentColor" fill-opacity="0.14" style="font-family:var(--font-display)">€</text>'
      : '<path d="M18 128c16-14 38-14 54 0M26 138c11-10 27-10 38 0" stroke="currentColor" stroke-opacity="0.18" stroke-width="1.4" fill="none"/>' +
        '<text x="36" y="138" font-size="16" font-weight="800" fill="currentColor" fill-opacity="0.14" style="font-family:var(--font-display)">₹</text>';

    if (accType === 'cash') {
      art = '<rect x="138" y="34" width="110" height="62" rx="10" transform="rotate(-14 193 65)" fill="currentColor" fill-opacity="0.09" stroke="currentColor" stroke-opacity="0.24" stroke-width="1.6"/>' +
        '<rect x="148" y="42" width="90" height="46" rx="6" transform="rotate(-14 193 65)" stroke="currentColor" stroke-opacity="0.18" stroke-width="1.2" stroke-dasharray="4 3"/>' +
        '<rect x="156" y="64" width="108" height="62" rx="10" transform="rotate(-4 210 95)" fill="currentColor" fill-opacity="0.11" stroke="currentColor" stroke-opacity="0.26" stroke-width="1.6"/>' +
        '<circle cx="192" cy="95" r="14" stroke="currentColor" stroke-opacity="0.26" stroke-width="1.5"/>' +
        '<text x="192" y="100" text-anchor="middle" font-size="15" font-weight="800" fill="currentColor" fill-opacity="0.28" style="font-family:var(--font-display)">' + curSym + '</text>' +
        '<path d="M12 146 Q 80 118 152 138 T 288 122" stroke="currentColor" stroke-opacity="0.16" stroke-width="1.6" fill="none"/>';
    } else if (accType === 'savings') {
      art = '<circle cx="212" cy="78" r="52" fill="currentColor" fill-opacity="0.07"/>' +
        '<ellipse cx="200" cy="92" rx="34" ry="23" fill="currentColor" fill-opacity="0.14" stroke="currentColor" stroke-opacity="0.3" stroke-width="1.8"/>' +
        '<path d="M232 84 h11 v13 h-10" fill="currentColor" fill-opacity="0.14" stroke="currentColor" stroke-opacity="0.3" stroke-width="1.6" stroke-linejoin="round"/>' +
        '<path d="M172 76 c-5 -8 1 -15 9 -11" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-opacity="0.28" stroke-width="1.5"/>' +
        '<path d="M180 112 v10 h9 v-8 M210 112 v10 h9 v-8" stroke="currentColor" stroke-opacity="0.28" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>' +
        '<path d="M166 88 c-8 -2 -10 -10 -4 -13" stroke="currentColor" stroke-opacity="0.26" stroke-width="1.5" stroke-linecap="round" fill="none"/>' +
        '<path d="M190 74 h18" stroke="currentColor" stroke-opacity="0.36" stroke-width="2" stroke-linecap="round"/>' +
        '<circle cx="199" cy="54" r="9" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-opacity="0.38" stroke-width="1.5"/>' +
        '<text x="199" y="58" text-anchor="middle" font-size="10.5" font-weight="800" fill="currentColor" fill-opacity="0.52" style="font-family:var(--font-display)">' + curSym + '</text>' +
        '<circle cx="218" cy="84" r="2.2" fill="currentColor" fill-opacity="0.45"/>' +
        '<path d="M150 42 l1.8 4 4 1.8 -4 1.8 -1.8 4 -1.8-4 -4-1.8 4-1.8z" fill="currentColor" fill-opacity="0.28"/>';
    } else if (accType === 'credit') {
      art = '<circle cx="232" cy="40" r="58" fill="currentColor" fill-opacity="0.08"/>' +
        '<circle cx="232" cy="40" r="40" stroke="currentColor" stroke-opacity="0.18" stroke-width="1.3" stroke-dasharray="5 4"/>' +
        '<path d="M-10 124 C 60 84, 130 144, 210 98 C 250 76, 275 90, 300 72" stroke="currentColor" stroke-opacity="0.24" stroke-width="1.8" fill="none"/>' +
        '<path d="M-10 142 C 70 102, 140 160, 224 116 C 256 98, 278 110, 300 94" stroke="currentColor" stroke-opacity="0.15" stroke-width="1.4" fill="none"/>' +
        '<path d="M188 46 l14 -6 14 6 v12 c0 10-6 17-14 21-8-4-14-11-14-21z" fill="currentColor" fill-opacity="0.1" stroke="currentColor" stroke-opacity="0.25" stroke-width="1.4"/>';
    } else if (accType === 'wallet') {
      art = '<circle cx="228" cy="76" r="56" stroke="currentColor" stroke-opacity="0.16" stroke-width="1.5"/>' +
        '<circle cx="228" cy="76" r="36" stroke="currentColor" stroke-opacity="0.22" stroke-width="1.5" stroke-dasharray="6 4"/>' +
        '<rect x="150" y="48" width="24" height="24" rx="4" stroke="currentColor" stroke-opacity="0.22" stroke-width="1.4"/>' +
        '<rect x="156" y="54" width="12" height="12" rx="2" fill="currentColor" fill-opacity="0.18"/>' +
        '<path d="M228 60 L 218 78 H 228 L 224 92 L 238 73 H 228 Z" fill="currentColor" fill-opacity="0.34"/>';
    } else {
      art = '<path d="M-10 112 Q 70 68 150 104 T 300 84" stroke="currentColor" stroke-opacity="0.22" stroke-width="2" fill="none"/>' +
        '<path d="M-10 132 Q 78 90 158 122 T 300 106 L 300 166 L -10 166 Z" fill="currentColor" fill-opacity="0.1"/>' +
        '<path d="M174 56 L 204 40 L 234 56 Z" fill="currentColor" fill-opacity="0.12" stroke="currentColor" stroke-opacity="0.26" stroke-width="1.4" stroke-linejoin="round"/>' +
        '<path d="M182 58v20M196 58v20M212 58v20M226 58v20M172 80h64" stroke="currentColor" stroke-opacity="0.26" stroke-width="1.6" stroke-linecap="round"/>';
    }
    return '<svg class="bank-card-art" viewBox="0 0 280 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + art + curMotif + curSeal + '</svg>';
  }

  function renderCardChipSVG() {
    return '<svg class="bank-chip" width="32" height="24" viewBox="0 0 32 24" aria-hidden="true">' +
      '<rect x="1" y="1" width="30" height="22" rx="5" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-opacity="0.45" stroke-width="1.4"/>' +
      '<path d="M1 9h10M21 9h10M1 15h10M21 15h10M11 1v22M21 1v22" stroke="currentColor" stroke-opacity="0.38" stroke-width="1.1"/>' +
      '</svg>';
  }

  function renderContactlessSVG() {
    return '<svg class="bank-nfc" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '<path d="M7.5 15.5a5 5 0 0 0 0-7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' +
      '<path d="M11 18a8.5 8.5 0 0 0 0-12" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' +
      '<path d="M14.5 20.5a12 12 0 0 0 0-17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' +
      '</svg>';
  }

  function renderBubSVG(opts) {
    var o = opts || {};
    var mood = o.mood || 'sleep';
    var compact = Boolean(o.compact);
    var waving = Boolean(o.waving);
    var isStanding = mood !== 'sleep';
    var cls = 'bub-svg bub-svg-' + mood +
      (isStanding ? ' bub-standing' : ' bub-sleeping') +
      (waving ? ' is-waving' : '') +
      (compact ? ' bub-compact' : ' bub-large');

    if (isStanding) {
      var sw = o.width || (compact ? 38 : 124);
      var sh = o.height || sw;
      var standEyes = '';
      if (mood === 'happy' || mood === 'good' || waving) {
        standEyes =
          '<path d="M40 43 Q44.5 38 49 43" stroke="#192436" stroke-width="3" stroke-linecap="round" fill="none"/>' +
          '<path d="M61 43 Q65.5 38 70 43" stroke="#192436" stroke-width="3" stroke-linecap="round" fill="none"/>' +
          '<ellipse cx="38" cy="49" rx="4.4" ry="2.5" fill="#f9a8d4" fill-opacity="0.72"/>' +
          '<ellipse cx="72" cy="49" rx="4.4" ry="2.5" fill="#f9a8d4" fill-opacity="0.72"/>';
      } else if (mood === 'warn') {
        standEyes =
          '<ellipse cx="45" cy="42" rx="3.4" ry="4" fill="#192436"/>' +
          '<circle cx="46.2" cy="40.6" r="1.2" fill="#ffffff"/>' +
          '<ellipse cx="65" cy="42" rx="3.4" ry="4" fill="#192436"/>' +
          '<circle cx="66.2" cy="40.6" r="1.2" fill="#ffffff"/>' +
          '<path d="M40 35 L48 37" stroke="#192436" stroke-width="2.2" stroke-linecap="round"/>' +
          '<path d="M70 35 L62 37" stroke="#192436" stroke-width="2.2" stroke-linecap="round"/>';
      } else {
        standEyes =
          '<g class="bub-eyes-blink">' +
          '<ellipse cx="45" cy="42" rx="3.4" ry="3.9" fill="#192436"/>' +
          '<circle cx="46.2" cy="40.7" r="1.2" fill="#ffffff"/>' +
          '<ellipse cx="65" cy="42" rx="3.4" ry="3.9" fill="#192436"/>' +
          '<circle cx="66.2" cy="40.7" r="1.2" fill="#ffffff"/>' +
          '</g>' +
          '<ellipse cx="38.5" cy="48.5" rx="3.8" ry="2.1" fill="#f9a8d4" fill-opacity="0.5"/>' +
          '<ellipse cx="71.5" cy="48.5" rx="3.8" ry="2.1" fill="#f9a8d4" fill-opacity="0.5"/>';
      }

      var waveMarks = (waving || mood === 'happy' || mood === 'good')
        ? '<g class="bub-wave-marks" stroke="#192436" stroke-width="2.1" stroke-linecap="round" fill="none">' +
          '<path d="M97 26 C100 30 100 35 97 39"/>' +
          '<path d="M103 23 C107 29 107 37 103 43"/>' +
          '</g>'
        : '';

      var standSparkle = (mood === 'happy' || mood === 'good' || waving) && !compact
        ? '<g class="bub-sparkle">' +
          '<path d="M16 26 l2 4.5 4.5 2 -4.5 2 -2 4.5 -2-4.5 -4.5-2 4.5-2z" fill="#f5b82e"/>' +
          '<path d="M94 14 l1.5 3.2 3.2 1.5 -3.2 1.5 -1.5 3.2 -1.5-3.2 -3.2-1.5 3.2-1.5z" fill="#52d1ae"/>' +
          '</g>'
        : '';

      return '<svg class="' + cls + '" width="' + sw + '" height="' + sh + '" viewBox="0 0 112 108" fill="none" aria-hidden="true">' +
        // Soft ground shadow
        '<ellipse cx="55" cy="98" rx="30" ry="5.5" fill="rgba(16, 42, 54, 0.22)"/>' +
        '<g class="bub-stand-body">' +
        // Two cute yellow feet
        '<ellipse cx="43" cy="93" rx="10" ry="5.5" fill="#f6ba31" stroke="#192436" stroke-width="2.8"/>' +
        '<ellipse cx="67" cy="93" rx="10" ry="5.5" fill="#f6ba31" stroke="#192436" stroke-width="2.8"/>' +
        // Left resting flipper
        '<path d="M27 56 C18 62 15 74 20 80 C24 84 30 78 33 68 Z" fill="#25316b" stroke="#192436" stroke-width="3" stroke-linejoin="round"/>' +
        // Right raised waving flipper
        '<g class="bub-wave-arm">' +
        '<path d="M80 57 C90 48 97 37 92 31 C88 26 79 34 73 48 Z" fill="#25316b" stroke="#192436" stroke-width="3" stroke-linejoin="round"/>' +
        '<path d="M81 51 C86 44 90 38 89 35" stroke="#4556a6" stroke-width="1.8" stroke-linecap="round" stroke-opacity="0.7"/>' +
        '</g>' +
        waveMarks +
        // Main upright chubby navy body with signature head tuft
        '<path d="M55 18 C51 11 46 13 46 19 C43 15 39 17 41 22 C31 27 26 39 27 53 C25 65 25 78 32 86 C39 92 47 93 55 93 C63 93 71 92 78 86 C85 78 85 65 83 53 C84 39 79 27 68 22 C65 19 60 18 55 18 Z" fill="#2c3979" stroke="#192436" stroke-width="3.2" stroke-linejoin="round"/>' +
        // Glossy crown highlight
        '<path d="M35 30 C41 23 50 21 58 22 C50 24 41 28 36 35 Z" fill="#5264b8" fill-opacity="0.72"/>' +
        // White heart-shaped face connected to cozy belly patch
        '<path d="M34 45 C33 32 41 26 49 28 C52.5 29 54 32 55 36 C56 32 57.5 29 61 28 C69 26 77 32 76 45 C75.5 51 73 54 71 57 C76 64 76 77 69 84 C65 88 60 89 55 89 C50 89 45 88 41 84 C34 77 34 64 39 57 C37 54 34.5 51 34 45 Z" fill="#f8fbff" stroke="#192436" stroke-width="2.4" stroke-linejoin="round"/>' +
        // Soft belly shadow crescent
        '<path d="M39 76 C42 84 48 88 55 88 C62 88 68 84 71 76 C66 81 61 83 55 83 C49 83 44 81 39 76 Z" fill="#dce6f4"/>' +
        // Eyes
        standEyes +
        // Cute golden beak
        '<path d="M50 48 C52 44.5 58 44.5 60 48 C58 52.2 52 52.2 50 48 Z" fill="#f6ba31" stroke="#192436" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<path d="M51.5 48.3 H58.5" stroke="#192436" stroke-width="1.3" stroke-linecap="round"/>' +
        '</g>' +
        standSparkle +
        '</svg>';
    }

    var w = o.width || (compact ? 46 : 158);
    var h = o.height || Math.round(w * 0.72);
    var eyesHTML =
      '<path d="M26 52 Q31.5 57.5 37 52" stroke="#192436" stroke-width="3.2" stroke-linecap="round" fill="none"/>' +
      '<path d="M49 52 Q54.5 57.5 60 52" stroke="#192436" stroke-width="3.2" stroke-linecap="round" fill="none"/>';

    var zzzHTML =
      '<g class="bub-zzz" fill="#192436" style="font-family:var(--font-display);font-weight:800">' +
      '<text class="bub-z1" x="62" y="24" font-size="11">z</text>' +
      '<text class="bub-z2" x="72" y="14" font-size="14">z</text>' +
      '</g>';

    return '<svg class="' + cls + '" width="' + w + '" height="' + h + '" viewBox="0 0 140 100" fill="none" aria-hidden="true">' +
      // Soft ground shadow
      '<ellipse cx="72" cy="84" rx="52" ry="7.5" fill="rgba(16, 42, 54, 0.2)"/>' +
      // Yellow feet tucked behind body
      '<path d="M107 75 C115 72 126 73 128 77 C129 80 120 82 110 81 Z" fill="#f6ba31" stroke="#192436" stroke-width="2.8" stroke-linejoin="round"/>' +
      '<path d="M108 79 C116 78 124 79 125 82 C125 84.5 116 85 107 83.5 Z" fill="#e5a01b" stroke="#192436" stroke-width="2.4" stroke-linejoin="round"/>' +
      // Tail nub
      '<path d="M108 42 C116 39 121 40 122 44 C122 48 117 51 110 53 Z" fill="#2c3979" stroke="#192436" stroke-width="3" stroke-linejoin="round"/>' +
      // Main cozy penguin body
      '<g class="bub-body">' +
      '<path d="M62 36 C70 25 90 22 103 33 C114 42 116 61 108 73 C101 82 84 84 64 83 C44 82 28 82 21 73 C13 62 15 41 26 30 C31 25 38 22 43 22 C44 17 48 16 50 20 C53 16 58 18 57 24 C62 27 65 31 66 36 Z" fill="#2c3979" stroke="#192436" stroke-width="3.2" stroke-linejoin="round"/>' +
      // Soft glossy crown highlight & back shading
      '<path d="M24 38 C29 29 39 26 48 27 C42 29 33 34 27 42 Z" fill="#5264b8" fill-opacity="0.72"/>' +
      '<path d="M74 30 C84 26 95 27 101 34 C93 33 83 36 75 43 Z" fill="#3f509d" fill-opacity="0.65"/>' +
      // Heart-shaped white face patch
      '<path d="M20 58 C19 42 27 33 36 35 C40 36 42 40 43 44 C44 40 46 36 50 35 C59 33 66 42 66 57 C66 71 58 79 44 79 C29 79 21 71 20 58 Z" fill="#f8fbff" stroke="#192436" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M22 61 C24 72 32 77 44 77 C56 77 63 72 64 62 C59 70 52 73 43 73 C34 73 27 69 22 61 Z" fill="#dce6f4"/>' +
      // Eyes
      eyesHTML +
      // Cute golden beak
      '<path d="M38 59 C40 56 46 56 48 59 C46 63.2 40 63.2 38 59 Z" fill="#f6ba31" stroke="#192436" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M39.5 59.5 H46.5" stroke="#192436" stroke-width="1.3" stroke-linecap="round"/>' +
      // Head cheek crease / neck fold
      '<path d="M62 42 C68 50 69 61 65 71" stroke="#192436" stroke-width="2.6" stroke-linecap="round" fill="none"/>' +
      // Cozy resting flipper
      '<g class="bub-flipper">' +
      '<path d="M66 59 C76 58 88 61 92 67 C94 71 89 76 79 76 C70 76 62 72 61 66 C60.5 62 63 59.5 66 59 Z" fill="#25316b" stroke="#192436" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M67 62 C74 61.5 82 63 86 66" stroke="#4556a6" stroke-width="2" stroke-linecap="round" fill="none" stroke-opacity="0.7"/>' +
      '</g>' +
      '</g>' +
      zzzHTML +
      '</svg>';
  }

  function renderTimeDotSVG(period) {
    var p = period || 'night';
    if (p === 'morning') {
      return '<svg width="14" height="14" viewBox="0 0 18 18" fill="none" aria-hidden="true">' +
        '<path d="M9 2.2v2M4 4.3l1.4 1.4M14 4.3l-1.4 1.4" stroke="#f59e0b" stroke-width="1.7" stroke-linecap="round"/>' +
        '<path d="M4.2 12.2a4.8 4.8 0 0 1 9.6 0Z" fill="#fbbf24" stroke="#d97706" stroke-width="1.1"/>' +
        '<path d="M2.2 13.8h13.6" stroke="#fb923c" stroke-width="1.6" stroke-linecap="round"/>' +
        '</svg>';
    }
    if (p === 'afternoon') {
      return '<svg width="14" height="14" viewBox="0 0 18 18" fill="none" aria-hidden="true">' +
        '<circle cx="9" cy="9" r="3.8" fill="#facc15" stroke="#d97706" stroke-width="1.2"/>' +
        '<path d="M9 1.8v2M9 14.2v2M1.8 9h2M14.2 9h2M3.9 3.9l1.4 1.4M12.7 12.7l1.4 1.4M14.1 3.9l-1.4 1.4M5.3 12.7l-1.4 1.4" stroke="#f59e0b" stroke-width="1.6" stroke-linecap="round"/>' +
        '</svg>';
    }
    if (p === 'evening') {
      return '<svg width="14" height="14" viewBox="0 0 18 18" fill="none" aria-hidden="true">' +
        '<path d="M4.4 11.4a4.6 4.6 0 0 1 9.2 0Z" fill="#fb923c" stroke="#c2410c" stroke-width="1.1"/>' +
        '<path d="M2 12.8h14" stroke="#f472b6" stroke-width="1.6" stroke-linecap="round"/>' +
        '<path d="M5 15.1h8" stroke="#a855f7" stroke-width="1.3" stroke-linecap="round" stroke-opacity="0.75"/>' +
        '</svg>';
    }
    return '<svg width="14" height="14" viewBox="0 0 18 18" fill="none" aria-hidden="true">' +
      '<path d="M11.6 2.8a5.7 5.7 0 1 0 3.6 9.8 4.8 4.8 0 0 1-3.6-9.8Z" fill="#fde68a" stroke="#ca8a04" stroke-width="1.05" stroke-linejoin="round"/>' +
      '<path d="M13.6 3.2l.45 1.15 1.15.45-1.15.45-.45 1.15-.45-1.15-1.15-.45 1.15-.45Z" fill="#e0e7ff"/>' +
      '</svg>';
  }

  function renderBubBadge(opts) {
    var o = opts || {};
    var mood = o.mood || 'sleep';
    var waving = Boolean(o.waving);
    var timePeriod = o.timePeriod || 'night';
    var greeting = o.greeting || '';
    var label = o.label || 'Open BUB assistant';
    var esc = S.STORE ? S.STORE.esc : function (v) { return String(v || ''); };
    var isStanding = mood !== 'sleep';
    return '<button type="button" class="bub-companion bub-mood-' + esc(mood) + (isStanding ? ' is-standing' : ' is-sleeping') + (greeting ? ' is-greeting' : '') + '" data-action="open-bub" aria-label="' + esc(label) + '" title="BUB · Tap for greeting &amp; insights">' +
      renderBubSVG({ width: isStanding ? 38 : 46, height: isStanding ? 37 : 33, mood: mood, waving: waving, compact: true }) +
      '<span class="bub-time-dot bub-time-' + esc(timePeriod) + '" aria-hidden="true">' + renderTimeDotSVG(timePeriod) + '</span>' +
      (greeting ? '<span class="bub-greet-pill" aria-live="polite">' + esc(greeting) + '</span>' : '') +
      '</button>';
  }

  S.GRAPHICS = {
    AVATAR_LABELS: AVATAR_LABELS,
    renderAvatar: renderAvatar,
    renderBudgetRing: renderBudgetRing,
    renderEmptyArt: renderEmptyArt,
    renderMoneyPotSVG: renderMoneyPotSVG,
    renderPotFlowGauge: renderPotFlowGauge,
    renderBankVaultSVG: renderBankVaultSVG,
    renderAccountCardArt: renderAccountCardArt,
    renderCardChipSVG: renderCardChipSVG,
    renderContactlessSVG: renderContactlessSVG,
    renderBubSVG: renderBubSVG,
    renderTimeDotSVG: renderTimeDotSVG,
    renderBubBadge: renderBubBadge
  };
})(typeof window !== 'undefined' ? window : globalThis);
