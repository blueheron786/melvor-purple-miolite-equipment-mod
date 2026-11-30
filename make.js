/**
 * Builds the actual zip. Or you can hand-build it with
 * all the files here. It also generates recolours of the 
 * Miolite equipment assets to create a purple variant.
 */
(async () => {
  const JSZip = (await import(
    "https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm"
  )).default;

  const items = [
    ["Miolite_Helmet", "armour_helmet_miolite.png"],
    ["Miolite_Boots", "armour_boots_miolite.png"],
    ["Miolite_Platelegs", "armour_platelegs_miolite.png"],
    ["Miolite_Platebody", "armour_platebody_miolite.png"],
    ["Miolite_Shield", "armour_shield_miolite.png"],
    ["Miolite_Sceptre", "miolite_sceptre.png"]
  ];

  const zip = new JSZip();
  const assetFolder = zip.folder("assets");
  const SHIFT = 105;

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r,g,b);
    const min = Math.min(r,g,b);
    const d = max-min;
    const l = (max+min)/2;
    let h = 0;
    let s = d === 0 ? 0 : d/(1-Math.abs(2*l-1));

    if (d !== 0) {
      if (max === r) h = ((g-b)/d)%6;
      else if (max === g) h = (b-r)/d+2;
      else h = (r-g)/d+4;
      h *= 60;
      if (h < 0) h += 360;
    }
    return [h,s,l];
  }

  function hslToRgb(h,s,l) {
    const c = (1-Math.abs(2*l-1))*s;
    const x = c*(1-Math.abs((h/60)%2-1));
    const m = l-c/2;
    let v;
    if (h < 60) v=[c,x,0];
    else if (h < 120) v=[x,c,0];
    else if (h < 180) v=[0,c,x];
    else if (h < 240) v=[0,x,c];
    else if (h < 300) v=[x,0,c];
    else v=[c,0,x];
    return v.map(n => Math.round((n+m)*255));
  }

  async function recolor(filename) {
    const url =
      "https://cdn2-main.melvor.net/assets/media/bank/" + filename;

    const response = await fetch(url);
    if (!response.ok) throw new Error("Failed to download " + filename);

    const bitmap = await createImageBitmap(await response.blob());
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;

    const context = canvas.getContext("2d", {
      willReadFrequently: true
    });

    context.drawImage(bitmap, 0, 0);

    const image = context.getImageData(
      0, 0, canvas.width, canvas.height
    );
    const p = image.data;

    for (let i=0; i<p.length; i+=4) {
      if (p[i+3] === 0) continue;

      const [h,s,l] = rgbToHsl(p[i],p[i+1],p[i+2]);

      if (s > 0.035) {
        const [r,g,b] = hslToRgb((h+SHIFT)%360,s,l);
        p[i]=r;
        p[i+1]=g;
        p[i+2]=b;
      }
    }

    context.putImageData(image,0,0);

    const blob = await new Promise(resolve =>
      canvas.toBlob(resolve,"image/png")
    );

    bitmap.close();
    if (!blob) throw new Error("PNG conversion failed");

    return blob;
  }

  try {
    console.log("Building Miolite Purple...");

    for (const [id, filename] of items) {
      const blob = await recolor(filename);
      assetFolder.file(filename.replace(".png","_purple.png"),blob);
      console.log("Created:",id);
    }

    zip.file("manifest.json", JSON.stringify({
      namespace: "miolitepurple",
      setup: "setup.mjs"
    },null,2));

    zip.file("setup.mjs", `
const targets = {
  "melvorF:Miolite_Helmet": "armour_helmet_miolite_purple.png",
  "melvorF:Miolite_Boots": "armour_boots_miolite_purple.png",
  "melvorF:Miolite_Platelegs": "armour_platelegs_miolite_purple.png",
  "melvorF:Miolite_Platebody": "armour_platebody_miolite_purple.png",
  "melvorF:Miolite_Shield": "armour_shield_miolite_purple.png",
  "melvorF:Miolite_Sceptre": "miolite_sceptre_purple.png"
};

export function setup(ctx) {
  ctx.onModsLoaded(() => {
    const registry = globalThis.game?.items?.registeredObjects;

    if (!registry || typeof registry.get !== "function") {
      console.error("[Miolite Purple] Item registry unavailable.");
      return;
    }

    let changed = 0;

    for (const [id, filename] of Object.entries(targets)) {
      const item = registry.get(id);

      if (!item) {
        console.warn("[Miolite Purple] Item not found:", id);
        continue;
      }

      // Do not overwrite another mod's item-specific media override.
      if (Object.getOwnPropertyDescriptor(item, "media")) {
        console.warn("[Miolite Purple] Existing media override; skipped:", id);
        continue;
      }

      Object.defineProperty(item, "media", {
        configurable: true,
        enumerable: false,
        get() {
          return ctx.getResourceUrl("assets/" + filename);
        }
      });

      changed++;
    }

    console.log("[Miolite Purple] Recolored item images:", changed);
  });
}
`);

    zip.file("README.md", `
# Miolite Purple

A visual-only mod for Melvor Idle 1.3.1.

- Changes six Miolite equipment sprites to violet.
- Preserves pixel shading, saturation, lightness and transparency.
- Does not change item stats or save data.
- Does not modify Ice equipment.
- Skips item images already overridden by another mod.

Namespace: miolitepurple
`);

    const result = await zip.generateAsync({
      type: "blob",
      compression: "DEFLATE",
      compressionOptions: {level: 6}
    });

    const link = document.createElement("a");
    const objectURL = URL.createObjectURL(result);
    link.href = objectURL;
    link.download = "Miolite-Purple-0.1.0.zip";
    link.click();

    setTimeout(() => URL.revokeObjectURL(objectURL),30000);

    console.log("SUCCESS: Miolite-Purple-0.1.0.zip created!");
  } catch (error) {
    console.error("BUILD FAILED:",error);
  }
})();
