export type ImageIntent =
  | "custom"
  | "diagram"
  | "blog-hero"
  | "product-mockup"
  | "room-restyle"
  | "hairstyle"
  | "ab-variants";

type BuildOptions = {
  intent: ImageIntent;
  description: string;
  scene?: string;
  hasReference: boolean;
};

export function intentRequiresReference(intent: ImageIntent): boolean {
  return (
    intent === "product-mockup" ||
    intent === "room-restyle" ||
    intent === "hairstyle"
  );
}

export function intentSupportsScenes(intent: ImageIntent): boolean {
  return (
    intent === "product-mockup" ||
    intent === "room-restyle" ||
    intent === "hairstyle" ||
    intent === "ab-variants"
  );
}

export function buildImagePrompt(opts: BuildOptions): string {
  const description = opts.description.trim();
  switch (opts.intent) {
    case "custom":
      return description;

    case "diagram":
      return [
        `Generate a clean educational diagram explaining the concept below. Style guidelines:`,
        `- Clear infographic illustration with labeled callouts for the key elements.`,
        `- Simple geometric shapes, neutral palette of 3-4 colors plus black for labels.`,
        `- Legible English text labels for the named parts. Minimal decorative flourishes — clarity first.`,
        `- White or off-white background. Reads as a textbook figure or explainer slide.`,
        ``,
        `Concept to diagram:`,
        `"""`,
        description,
        `"""`,
      ].join("\n");

    case "blog-hero":
      return [
        `Generate a high-quality blog post hero image illustrating the topic below.`,
        `- 16:9 wide aspect ratio.`,
        `- Editorial / magazine quality, atmospheric and inviting.`,
        `- Compose so there is clear negative space on the LEFT or RIGHT third for headline text overlay (do not render any text on the image yourself).`,
        `- Photographic or painterly — pick whatever fits the topic — but consistent and polished.`,
        ``,
        `Article topic:`,
        `"""`,
        description,
        `"""`,
      ].join("\n");

    case "product-mockup": {
      const scene = (opts.scene ?? "").trim();
      const hasRef = opts.hasReference;
      return [
        `Composite the product${hasRef ? " shown in the reference image" : ""} into a lifestyle scene as described below.`,
        `- ${hasRef ? "The reference product MUST remain recognizable — same shape, same colors, same label. Do not redesign or restyle the product itself; only place it into the scene." : "Imagine the product based on the description and place it in the scene."}`,
        `- Match natural lighting and shadow direction of the new scene to the product so the composite reads as a real photograph.`,
        `- Photorealistic editorial product photography aesthetic. Considered framing, soft natural light, shallow depth of field.`,
        `- No text, watermark, or overlay graphics.`,
        ``,
        `Product description (additional context):`,
        `"""`,
        description,
        `"""`,
        ``,
        `Scene to place the product into:`,
        `"""`,
        scene || "(no scene provided — invent an appropriate lifestyle setting)",
        `"""`,
      ].join("\n");
    }

    case "room-restyle": {
      const scene = (opts.scene ?? "").trim();
      const hasRef = opts.hasReference;
      return [
        `Re-decorate the empty or staged interior${hasRef ? " shown in the reference image" : " described below"} in the requested style — KEEP the room's architecture, wall positions, window placement, ceiling, and lighting direction.`,
        `- ${hasRef ? "The reference room's geometry must remain identical. Only fill in furniture, art, plants, textiles, and decor for the requested style." : "Imagine the empty room based on the description; then decorate it."}`,
        `- Photorealistic interior photography aesthetic, warm and inviting, magazine-quality.`,
        `- No text, no watermark, no floor plan overlays — just the photograph.`,
        ``,
        `Original room context:`,
        `"""`,
        description,
        `"""`,
        ``,
        `Decoration style to apply:`,
        `"""`,
        scene || "(no style provided — pick a tasteful contemporary look)",
        `"""`,
      ].join("\n");
    }

    case "hairstyle": {
      const scene = (opts.scene ?? "").trim();
      const hasRef = opts.hasReference;
      return [
        `Render a hairstyle preview on the same person${hasRef ? " shown in the reference photo" : " described below"}.`,
        `- ${hasRef ? "The reference subject's face shape, skin tone, age, and identity must remain UNCHANGED — only the hair changes. Keep the lighting and crop similar to the reference." : "Imagine the subject from the description, then apply the requested hairstyle."}`,
        `- Photorealistic portrait, head-and-shoulders crop, neutral-confident expression, soft studio lighting.`,
        `- No text, no captions, no logos.`,
        ``,
        `Subject context:`,
        `"""`,
        description,
        `"""`,
        ``,
        `Hairstyle to apply:`,
        `"""`,
        scene || "(no hairstyle provided — pick a flattering modern cut for this face shape)",
        `"""`,
      ].join("\n");
    }

    case "ab-variants": {
      const scene = (opts.scene ?? "").trim();
      return [
        `Generate ONE variant of the prompt below in the SPECIFIC stylistic treatment requested. The base subject + composition stay the same; the rendering / treatment changes.`,
        `- The treatment is specified separately so when 4-6 of these are run in parallel they read as A/B-test variants of the same idea.`,
        `- No text on the image.`,
        ``,
        `Base prompt:`,
        `"""`,
        description,
        `"""`,
        ``,
        `Treatment for THIS variant (e.g. "cinematic 35mm photo", "flat vector illustration", "anime cel shaded", "low-poly 3D"):`,
        `"""`,
        scene || "(no treatment specified — pick a polished modern editorial look)",
        `"""`,
      ].join("\n");
    }
  }
}
