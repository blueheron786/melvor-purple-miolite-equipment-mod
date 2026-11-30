
export function setup(ctx) {
    ctx.onCharacterLoaded((modCtx) => {
        const targets = {
            "melvorF:Miolite_Helmet": [
                "armour_helmet_miolite.png",
                "armour_helmet_miolite_purple.png"
            ],
            "melvorF:Miolite_Boots": [
                "armour_boots_miolite.png",
                "armour_boots_miolite_purple.png"
            ],
            "melvorF:Miolite_Platelegs": [
                "armour_platelegs_miolite.png",
                "armour_platelegs_miolite_purple.png"
            ],
            "melvorF:Miolite_Platebody": [
                "armour_platebody_miolite.png",
                "armour_platebody_miolite_purple.png"
            ],
            "melvorF:Miolite_Shield": [
                "armour_shield_miolite.png",
                "armour_shield_miolite_purple.png"
            ],
            "melvorF:Miolite_Sceptre": [
                "miolite_sceptre.png",
                "miolite_sceptre_purple.png"
            ]
        };

        const replacements = new Map();

        for (const [id, [original, purple]] of Object.entries(targets)) {
            const item = game.items.registeredObjects.get(id);
            if (!item) continue;

            const url = modCtx.getResourceUrl("assets/" + purple);

            Object.defineProperty(item, "media", {
                configurable: true,
                enumerable: false,
                get() {
                    return url;
                }
            });

            replacements.set(original, url);
        }

        function refreshImages() {
            for (const selector of [
                "img.bank-img",
                 "img.combat-equip-img"
            ]) {
                document.querySelectorAll(selector).forEach(img => {
                    const src = img.getAttribute("src") || "";

                    for (const [original, replacement] of replacements) {
                        if (src.endsWith("/" + original)) {
                            img.src = replacement;
                            break;
                        }
                    }
                });
            }
        }

        refreshImages();

        const observer = new MutationObserver(refreshImages);

        observer.observe(document.body, {
            subtree: true,
            childList: true,
            attributes: true,
            attributeFilter: ["src"]
        });
    });
}
