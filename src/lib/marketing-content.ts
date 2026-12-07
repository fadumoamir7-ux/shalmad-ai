export const FEATURE_PAGES = [
  {
    slug: "ai-video",
    eyebrow: "AI Video",
    title: "AI videos that look like a real person filmed them.",
    summary:
      "Start from text, a photo, or a product image. SHALMAD Director plans camera, light and timing before you spend credits.",
    steps: [
      "Bring a brief, photo or product asset.",
      "Let Director plan shots and flag risks.",
      "Choose a verified model, length and format.",
      "Generate, review, and save the real output.",
    ],
  },
  {
    slug: "text-to-video",
    eyebrow: "Text to Video",
    title: "Describe it. Get a creator video.",
    summary:
      "Write a plain brief — who, where, what, product, camera. Director turns it into a model-ready prompt.",
    steps: [
      "Write who is on camera and where they are.",
      "Describe one or two clear actions.",
      "Add product and handheld framing notes.",
      "Review the Director storyboard, then generate.",
    ],
  },
  {
    slug: "image-to-video",
    eyebrow: "Image to Video",
    title: "Turn one photo into a real-looking video.",
    summary:
      "Upload a still. Keep face, clothing and product identity while adding natural handheld motion.",
    steps: [
      "Upload a sharp, well-lit photo.",
      "Confirm identity and product details.",
      "Edit suggested motion from Director.",
      "Generate with a model that accepts a first frame.",
    ],
  },
  {
    slug: "product-ugc",
    eyebrow: "Product UGC",
    title: "Your product, in a real person’s hands.",
    summary:
      "Save a product photo once. Reuse it across scenes with label readability and realistic scale.",
    steps: [
      "Upload the product to Assets.",
      "Pick a scene or template.",
      "Describe the action in plain words.",
      "Generate variations and keep the best label read.",
    ],
  },
  {
    slug: "ai-image",
    eyebrow: "AI Image",
    title: "Product photos and ad images, generated.",
    summary:
      "Create packaging and lifestyle stills with verified image models, then optionally animate them.",
    steps: [
      "Choose what happens, where, and style.",
      "Select a verified image model.",
      "Generate and save to Assets.",
      "Continue to Image to Video when ready.",
    ],
  },
  {
    slug: "motion-control",
    eyebrow: "Motion Control",
    title: "Copy the motion. Keep the person.",
    summary:
      "Upload a character photo and a reference video. Available only when OpenRouter exposes a matching model.",
    steps: [
      "Upload a clear character photo.",
      "Add a reference motion video you may use.",
      "Choose framing preference.",
      "Generate only if a motion-capable model is enabled.",
    ],
  },
] as const;

export const MODEL_CHIPS = [
  {
    label: "OpenAI Image",
    icon: "https://cdn.jsdelivr.net/npm/@lobehub/icons-static-svg@1.95.1/icons/openai.svg",
  },
  {
    label: "Kling 4.0",
    icon: "https://cdn.jsdelivr.net/npm/@lobehub/icons-static-svg@1.95.1/icons/kling.svg",
  },
  {
    label: "Seedance 2.5",
    icon: "https://cdn.jsdelivr.net/npm/@lobehub/icons-static-svg@1.95.1/icons/bytedance.svg",
  },
  {
    label: "Nano Banana Pro",
    icon: "https://cdn.jsdelivr.net/npm/@lobehub/icons-static-svg@1.95.1/icons/google.svg",
  },
  {
    label: "Gemini Omni 1.2 Flash",
    icon: "https://cdn.jsdelivr.net/npm/@lobehub/icons-static-svg@1.95.1/icons/gemini-color.svg",
  },
] as const;

export const MODEL_SHOWCASE = [
  {
    name: "Gemini Omni family",
    modality: "Video",
    note: "Text/image to video with sound when listed by OpenRouter.",
  },
  {
    name: "Seedance family",
    modality: "Video",
    note: "Prompt or photo starts; durations/ratios from live catalog.",
  },
  {
    name: "Kling family",
    modality: "Video",
    note: "Cinematic clips / motion transfer only if capability is verified.",
  },
  {
    name: "OpenAI / Google image models",
    modality: "Image",
    note: "Packaging and lifestyle stills via OpenRouter image APIs.",
  },
] as const;

export const PLANS = [
  {
    name: "Mini",
    price: "$3",
    credits: "300",
    creditsLabel: "300 credits",
    approx: "2 videos",
    about: "About 2 × 5s Seedance 2 videos or 14 images",
  },
  {
    name: "Basic",
    price: "$9",
    credits: "900",
    creditsLabel: "900 credits",
    approx: "7 videos",
    about: "About 7 × 5s Seedance 2 videos or 42 images",
  },
  {
    name: "Starter",
    price: "$29",
    credits: "2,900",
    creditsLabel: "2,900 credits",
    approx: "25 videos",
    about: "About 25 × 5s Seedance 2 videos or 138 images",
  },
  {
    name: "Creator",
    price: "$59",
    credits: "5,900",
    creditsLabel: "5,900 credits",
    approx: "51 videos",
    about: "About 51 × 5s Seedance 2 videos or 280 images",
  },
  {
    name: "Studio",
    price: "$99",
    credits: "9,900",
    creditsLabel: "9,900 credits",
    approx: "86 videos",
    about: "About 86 × 5s Seedance 2 videos or 471 images",
  },
] as const;

export const SHOWCASE_ITEMS = [
  {
    title: "Beard kit",
    tags: ["Beauty", "E-commerce"],
    src: "https://hufanugc.com/media/site/home_hero/sv_f6e75a40a7736be78f57-cover-4c56de90.jpg",
  },
  {
    title: "Haircare",
    tags: ["Beauty", "Wellness"],
    src: "https://hufanugc.com/media/site/home_hero/sv_bda53f719f55ebbe3e94-cover-1fa4f0e6.jpg",
  },
  {
    title: "Eid outfit",
    tags: ["Fashion"],
    src: "https://hufanugc.com/media/site/home_hero/sv_d037241a80fb9cafaa62-cover-382eb117.jpg",
  },
  {
    title: "Family care",
    tags: ["Wellness", "E-commerce"],
    src: "https://hufanugc.com/media/site/home_hero/sv_92902e7957b2a9d40e1b-cover-3690b4b7.jpg",
  },
  {
    title: "Coffee moment",
    tags: ["E-commerce"],
    src: "https://hufanugc.com/media/site/home_hero/sv_51d7bb2bf7b876590c09-cover-628dee03.jpg",
  },
  {
    title: "Skincare shelfie",
    tags: ["Beauty"],
    src: "https://hufanugc.com/media/site/home_hero/sv_bda53f719f55ebbe3e94-cover-1fa4f0e6.jpg",
  },
  {
    title: "Product unbox",
    tags: ["E-commerce", "Fashion"],
    src: "https://hufanugc.com/media/site/home_hero/sv_d037241a80fb9cafaa62-cover-382eb117.jpg",
  },
  {
    title: "Morning routine",
    tags: ["Wellness", "Beauty"],
    src: "https://hufanugc.com/media/site/home_hero/sv_92902e7957b2a9d40e1b-cover-3690b4b7.jpg",
  },
] as const;

export const FAQ_ITEMS = [
  {
    q: "Do I need prompt engineering skills?",
    a: "No. Write a rough idea. SHALMAD Director expands camera, lighting, motion and realism before generation.",
  },
  {
    q: "Are all listed models available here?",
    a: "Only models verified through OpenRouter are enabled. Unsupported tools show as unavailable — never fake success.",
  },
  {
    q: "Is payment processing included?",
    a: "No. This build has no checkout. Credits can be granted by an admin when configured.",
  },
  {
    q: "Where are my files stored?",
    a: "Private Cloudflare R2 objects under your user path, with ownership checks before download URLs are issued.",
  },
] as const;
