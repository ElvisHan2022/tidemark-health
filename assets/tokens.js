// Generated from design/tokens.json by scripts/build_tokens.py. Do not edit.
export default {
 "_about": "The one source of colour and effect settings for Tidemark. Edit here, then run: python scripts/build_tokens.py (writes assets/tokens.css and assets/tokens.js). No colour is typed anywhere else.",
 "site": {
  "light": {
   "text": "#1f1f1f",
   "muted": "#666666",
   "line": "#e2e2e2",
   "faint": "#f4f4f4",
   "bg": "#ffffff",
   "accent": "#2f4470",
   "q-bloom": "#2a7f62",
   "q-hot": "#b5523b",
   "q-crowd": "#7d828c",
   "q-dorm": "#3b6ea8",
   "q-quiet": "#a07a1f",
   "ok": "#2a7f62",
   "miss": "#b5523b"
  },
  "dark": {
   "text": "#e8e8e8",
   "muted": "#9a9a9a",
   "line": "#2c2c2c",
   "faint": "#1b1b1b",
   "bg": "#121212",
   "accent": "#9db4e6",
   "q-bloom": "#5cc19a",
   "q-hot": "#e48a6f",
   "q-crowd": "#a3a8b1",
   "q-dorm": "#7fa8dc",
   "q-quiet": "#d3ad55",
   "ok": "#5cc19a",
   "miss": "#e48a6f"
  }
 },
 "landing": {
  "shallows": {
   "about": "Default in light mode. Pale sea-glass, sand and shell: low chroma so it sits next to Academia's white page and navy accent, and dark text stays above 4.5:1 on every blend.",
   "text": "#17202b",
   "muted": "#3d4650",
   "glass": "#ffffff8c",
   "button": "#17202b",
   "button-text": "#ffffff",
   "shadow": "#0000001f",
   "fallback": [
    "#dce8f3",
    "#f6efe4",
    "#a9cbd8"
   ],
   "sections": {
    "hero": {
     "c1": "#dce8f3",
     "c2": "#f6efe4",
     "c3": "#a9cbd8",
     "speed": 0.35
    },
    "tide": {
     "c1": "#e3f1ec",
     "c2": "#f7f3ea",
     "c3": "#a8d5c4",
     "speed": 0.7
    },
    "topics": {
     "c1": "#fbe8da",
     "c2": "#fdf6ee",
     "c3": "#f2c4a2",
     "speed": 1.0
    },
    "connect": {
     "c1": "#e2e9f5",
     "c2": "#f3f1ea",
     "c3": "#b9c6e4",
     "speed": 0.3
    },
    "journey": {
     "c1": "#e6ecf7",
     "c2": "#ffffff",
     "c3": "#bccbe8",
     "speed": 0.3
    },
    "how": {
     "c1": "#eaf2e6",
     "c2": "#faf8f2",
     "c3": "#c6dcb9",
     "speed": 0.25
    },
    "end": {
     "c1": "#dce8f3",
     "c2": "#f6efe4",
     "c3": "#b5cbe6",
     "speed": 0.4
    }
   }
  },
  "deepwater": {
   "about": "Default in dark mode, and the bolder option for light mode. Night sea: navy, kelp green and a warm ember for the fastest-moving section. Light text stays above 4.5:1; the navy echoes Academia's accent #2f4470.",
   "text": "#eef2f6",
   "muted": "#cfd7df",
   "glass": "#0a101a73",
   "button": "#eef2f6",
   "button-text": "#0f1a2b",
   "shadow": "#00000059",
   "fallback": [
    "#0e1828",
    "#1a3150",
    "#235060"
   ],
   "sections": {
    "hero": {
     "c1": "#0e1828",
     "c2": "#1a3150",
     "c3": "#235060",
     "speed": 0.35
    },
    "tide": {
     "c1": "#0d1f1c",
     "c2": "#163a33",
     "c3": "#1f5a4c",
     "speed": 0.7
    },
    "topics": {
     "c1": "#241612",
     "c2": "#4a2a1e",
     "c3": "#6b3b25",
     "speed": 1.0
    },
    "connect": {
     "c1": "#0a1222",
     "c2": "#141f3d",
     "c3": "#24305e",
     "speed": 0.3
    },
    "journey": {
     "c1": "#0f1626",
     "c2": "#1b2944",
     "c3": "#2c4170",
     "speed": 0.3
    },
    "how": {
     "c1": "#121a12",
     "c2": "#22331f",
     "c3": "#33502c",
     "speed": 0.25
    },
    "end": {
     "c1": "#0e1828",
     "c2": "#1a3150",
     "c3": "#2a4a78",
     "speed": 0.4
    }
   }
  }
 },
 "effects": {
  "about": "Shared by the gradient and any three.js scene (the hospital pipeline renders).",
  "grain": 0.035,
  "strength": 1.4,
  "density": 1.1,
  "dpr_cap_mobile": 1.0,
  "dpr_cap_desktop": 1.5,
  "render_scale_mobile": 0.35,
  "render_scale_desktop": 0.5,
  "output_color_space": "SRGBColorSpace",
  "tone_mapping": "ACESFilmicToneMapping",
  "exposure": 1.0,
  "bloom": false,
  "antialias": true,
  "ease": "power2.out",
  "reveal_seconds": 0.9,
  "scrub_seconds": 0.8
 },
 "three": {
  "about": "Material and light language for the hospital pipeline (journey.html, three 0.187.0). Values match journey.html as merged in PR #6; its background and fog equal the shallows 'journey' scene colour c2 (#ffffff), so the render sits in the same air as the gradient behind it.",
  "hemisphere_sky": "#ffffff",
  "hemisphere_ground": "#e4e7ea",
  "fog": "#ffffff",
  "background": "#ffffff",
  "material": {
   "type": "MeshStandardMaterial",
   "roughness": 0.65,
   "metalness": 0.0,
   "base": "#f2f3f4",
   "roof": "#e4e7ea"
  },
  "accents": {
   "ai_part": "#139085",
   "all_papers": "#d3d6d9",
   "highlight": "#b5523b"
  },
  "ai_tiers": [
   "#c9d4e6",
   "#8ea6cc",
   "#4d6ea8",
   "#1f3a68"
  ],
  "field_map_lights": {
   "about": "The Academia 3D field map (assets/map3d.js): neutral white light so region colours read true.",
   "sky": "#ffffff",
   "ground": "#888888",
   "sun": "#ffffff"
  }
 },
 "constellation": {
  "about": "The keyword sky (constellation.html, assets/constellation.js). Night is the default there: stars read best on dark. Day is a printed star chart: ink on paper, no glow. groups are used in order, biggest group first; an eighth group and later use other. Gold is kept for one meaning only: growing much faster than AI in medicine.",
  "night": {
   "bg": "#070d19",
   "bg2": "#10203a",
   "text": "#eef2f6",
   "muted": "#a9b6c6",
   "line": "#26364f",
   "panel": "#0c1526e6",
   "gold": "#ffce6b",
   "dust": "#8fa6c8",
   "other": "#a9b6c6",
   "groups": [
    "#338ced",
    "#e76624",
    "#00a888",
    "#eb6263",
    "#9887ef",
    "#e24d8b",
    "#0aac23"
   ]
  },
  "day": {
   "bg": "#fbfaf6",
   "bg2": "#eef2f4",
   "text": "#17202b",
   "muted": "#56606c",
   "line": "#d5d9dc",
   "panel": "#fffffff0",
   "gold": "#a86a00",
   "dust": "#b9c0c8",
   "other": "#56606c",
   "groups": [
    "#257de0",
    "#d9581a",
    "#009a7c",
    "#c93a3b",
    "#6a4ce2",
    "#d64c84",
    "#008a17"
   ]
  }
 }
};
