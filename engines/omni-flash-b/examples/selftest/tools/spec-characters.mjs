// CHARACTER_SPEC of the self-test slice (four characters of "The Girl They Called Ugly"). Same format as a real spec; see the comments in production-template/tools/spec-characters.mjs.

export const CHARACTER_SPEC = {
  "CHAR-CLARA": {
    "minor": true,
    "ageYears": "sixteen to seventeen",
    "canon": [
      {
        "src": "characters",
        "quote": "Dark brown skin, a soft plump build, a round face with full cheeks and clear freckles, thick glasses that make her eyes look smaller"
      },
      {
        "src": "characters",
        "quote": "Natural curly ginger hair, a little messy"
      },
      {
        "src": "characters",
        "quote": "She wears a baggy yellow hoodie, gray trousers, sometimes an old cardigan; plain colors, almost no makeup"
      }
    ],
    "design": {
      "role": "a brilliant, kind, overlooked student who is the top of her class and the target of the whole school",
      "status": "a scholarship-minded student from a worn household; plain, unfashionable, comfortable clothes",
      "temperament": "sensitive, anxious and self-effacing; her shoulders and eyes apologise before her mouth does",
      "ageMarks": "a teenager of about sixteen to seventeen: smooth youthful skin, a round soft jaw, still a child in the cheeks",
      "build": "average height, a soft plump build with a full rounded body that her loose clothes try to hide",
      "bearing": "shoulders curled inward, chin tucked toward her chest, arms hugging a book to her torso, weight on the balls of her feet as if ready to step out of the way",
      "face": "a round face with full cheeks and a soft chin, clear freckles across the nose and cheeks, a wide gentle mouth, dark brown eyes that look small behind thick lenses, soft natural brows",
      "hairGrooming": "natural curly ginger hair, thick, a little messy and frizzing at the edges, falling around the face to the shoulders; no makeup; thick-framed dark glasses on the nose",
      "wardrobeCategory": "baggy school hoodie outfit",
      "wardrobe": "a baggy mustard-yellow hoodie several sizes too big, plain gray trousers, worn flat sneakers, thick-framed dark glasses, no jewelry",
      "silhouette": "a soft rounded figure swallowed by a big yellow hoodie, a mass of curly ginger hair, hunched around a stack of books",
      "wear": "clean but long-worn: the hoodie washed so often its cuffs are stretched and the fleece is pilled, the gray trousers soft and a little shiny at the knees, the flat sneakers scuffed at the toes with gray laces; the glasses mended at one hinge"
    },
    "details": ["the pilled mustard-yellow fleece of the hoodie cuff, stretched over her hand","the thick-framed dark glasses, one hinge mended","the worn flat sneakers with scuffed toes"],
    "gender": "girl",
    "marks": [{ "kind": "freckles", "area": "cheeks", "quote": "a round face with full cheeks and clear freckles" }],
    "colors": [
      {
        "label": "SKIN",
        "hex": "#6B4529",
        "descriptor": "dark brown skin with clear freckles",
        "derivedColor": true
      },
      {
        "label": "HAIR",
        "hex": "#B9511F",
        "descriptor": "natural curly ginger, copper-orange",
        "derivedColor": true
      },
      {
        "label": "EYES",
        "hex": "#3B2A20",
        "descriptor": "dark brown",
        "derivedColor": true
      },
      {
        "label": "HOODIE",
        "hex": "#E0B53A",
        "descriptor": "mustard yellow",
        "derivedColor": true
      },
      {
        "label": "TROUSERS",
        "hex": "#7B7B7B",
        "descriptor": "plain gray",
        "derivedColor": true
      },
      {
        "label": "GLASSES",
        "hex": "#262626",
        "descriptor": "thick dark frames",
        "derivedColor": true
      }
    ],
    "outfits": [
      {
        "code": "CARDIGAN",
        "from": "EP01-S3",
        "to": "EP01-S4",
        "wardrobeCategory": "school outfit with an old cardigan",
        "wardrobe": "her baggy mustard-yellow hoodie with an old faded gray cardigan worn over it, the plain gray trousers, worn flat sneakers and the thick dark glasses unchanged",
        "colors": [
          {
            "label": "CARDIGAN",
            "hex": "#8A8A8A",
            "descriptor": "faded gray knit",
            "derivedColor": true
          }
        ],
        "inferred": "the character sheet says she sometimes wears an old cardigan; the self-test slice uses it for the hallway and entrance scenes so that a reference variant exists"
      }
    ]
  },
  "CHAR-LUCAS": {
    "minor": true,
    "ageYears": "seventeen",
    "canon": [
      {
        "src": "characters",
        "quote": "Tall, broad-shouldered, with a firm muscular build, a short buzz cut and strong facial lines"
      },
      {
        "src": "characters",
        "quote": "Streetwear / sporty bad boy: a basketball jersey, a varsity jacket, cargo trousers, sneakers and a silver chain"
      }
    ],
    "design": {
      "role": "the swaggering captain of the basketball team who uses charm as a weapon",
      "status": "campus athlete king; flashes team gear and a chain, and expects the room to make way",
      "temperament": "cocky, mocking and impatient; sweet-talks when he wants something and snaps when refused",
      "ageMarks": "a teenager of about seventeen: a strong jaw already, clear skin, a hint of shadow on the upper lip",
      "build": "tall, about six foot two, broad shoulders, a thick athletic chest and arms, long legs",
      "bearing": "a lazy swagger, shoulders rolled back, chin slightly raised, jacket hanging loose, weight rocking from foot to foot",
      "face": "a strong square face with a heavy brow, a firm jaw, a slightly crooked confident smirk, dark brown eyes under straight brows and a straight nose",
      "hairGrooming": "a short black buzz cut cut close to the scalp, clean-shaven; a thin silver chain at the neck",
      "wardrobeCategory": "basketball streetwear",
      "wardrobe": "a gold-and-navy number jersey under a navy-and-gold varsity jacket worn loosely over the shoulders, khaki cargo trousers, white high-top basketball sneakers, a thin silver chain",
      "silhouette": "a wide-shouldered figure with a loose navy jacket hanging off his shoulders and a shaved head",
      "wear": "expensive team gear treated carelessly: the varsity jacket is new but creased from being thrown over a shoulder, the sneakers white with a fresh crease across the toe box, the chain kept bright"
    },
    "details": ["the gold trim and navy body of the varsity jacket","the thin silver chain at his neck over the jersey collar","the white high-top basketball sneakers"],
    "gender": "boy",
    "colors": [
      {
        "label": "SKIN",
        "hex": "#A9714B",
        "descriptor": "warm medium-brown skin",
        "derivedColor": true
      },
      {
        "label": "HAIR",
        "hex": "#141414",
        "descriptor": "black buzz cut",
        "derivedColor": true
      },
      {
        "label": "EYES",
        "hex": "#2B1C14",
        "descriptor": "dark brown",
        "derivedColor": true
      },
      {
        "label": "JACKET",
        "hex": "#1D2B52",
        "descriptor": "navy varsity body with gold trim",
        "derivedColor": true
      },
      {
        "label": "JERSEY",
        "hex": "#D4A62A",
        "descriptor": "gold",
        "derivedColor": true
      },
      {
        "label": "CARGOS",
        "hex": "#B4A583",
        "descriptor": "khaki",
        "derivedColor": true
      },
      {
        "label": "SHOES",
        "hex": "#F2F2F2",
        "descriptor": "white",
        "derivedColor": true
      },
      {
        "label": "CHAIN",
        "hex": "#C0C4C8",
        "descriptor": "silver",
        "derivedColor": true
      }
    ]
  },
  "CHAR-LIAM": {
    "minor": true,
    "ageYears": "seventeen",
    "canon": [
      {
        "src": "characters",
        "quote": "About six foot one to six foot three, bright blond hair, blue eyes, a balanced build and a refined face"
      },
      {
        "src": "characters",
        "quote": "Old money / preppy: a white shirt, a sweater, a blazer, a minimalist watch, clothes that fit him perfectly"
      }
    ],
    "design": {
      "role": "the billionaire heir who is also the hardest worker in school, calm and a little proud",
      "status": "quiet old money: perfectly tailored, nothing loud, a watch that costs more than a car",
      "temperament": "composed, dry and observant; hides feeling behind teasing until it slips out",
      "ageMarks": "a teenager of about seventeen: a clean fine jawline, clear fair skin, a young face with an older stillness",
      "build": "tall, about six foot two, lean and balanced with straight shoulders and long arms",
      "bearing": "upright, unhurried, one hand in a pocket, head tilted slightly when he listens",
      "face": "a refined, fine-featured face with a straight nose, a sharp jaw, steady blue eyes under level brows and a mouth that lifts at one corner",
      "hairGrooming": "bright blond hair, neatly cut and swept lightly to one side, clean-shaven; a minimalist steel-and-leather wristwatch",
      "wardrobeCategory": "tailored preppy school uniform",
      "wardrobe": "a tailored navy school blazer over a crisp white shirt and a cream knit vest, charcoal trousers, polished brown leather shoes, a minimalist wristwatch",
      "silhouette": "a tall straight figure in a dark blazer with a pale shirt and pale blond hair",
      "wear": "quietly cared for: the blazer pressed with soft natural creases at the elbows, the shirt collar crisp, the brown shoes polished with the fine creases of real wear, the watch strap supple from use"
    },
    "details": ["the minimalist steel-and-leather wristwatch at the shirt cuff","the cream knit vest under the navy blazer lapel","the polished brown leather shoes"],
    "gender": "boy",
    "colors": [
      {
        "label": "SKIN",
        "hex": "#EBCBB1",
        "descriptor": "fair skin",
        "derivedColor": true
      },
      {
        "label": "HAIR",
        "hex": "#E3C47A",
        "descriptor": "bright blond",
        "derivedColor": true
      },
      {
        "label": "EYES",
        "hex": "#4F86B8",
        "descriptor": "clear blue",
        "derivedColor": true
      },
      {
        "label": "BLAZER",
        "hex": "#1B2742",
        "descriptor": "deep navy",
        "derivedColor": true
      },
      {
        "label": "SHIRT",
        "hex": "#FAFAFA",
        "descriptor": "white",
        "derivedColor": true
      },
      {
        "label": "VEST",
        "hex": "#E9DFC9",
        "descriptor": "cream knit",
        "derivedColor": true
      },
      {
        "label": "TROUSERS",
        "hex": "#3C3F45",
        "descriptor": "charcoal",
        "derivedColor": true
      },
      {
        "label": "SHOES",
        "hex": "#6A4328",
        "descriptor": "polished brown leather",
        "derivedColor": true
      }
    ]
  },
  "CHAR-SOPHIE": {
    "minor": true,
    "ageYears": "seventeen",
    "canon": [
      {
        "src": "characters",
        "quote": "The same brown skin tone as the family, tall and slender with model proportions, a sharp striking face, long glossy hair"
      },
      {
        "src": "characters",
        "quote": "Rich popular girl: a fitted dress or cropped top, a designer handbag, luxurious accessories, sharp makeup"
      }
    ],
    "design": {
      "role": "the popular, envied older sister whose charm is a mask over contempt",
      "status": "rich-girl campus royalty: designer pieces and every accessory chosen to be seen",
      "temperament": "vain, quick to envy, theatrical; sweet for an audience and cold in private",
      "ageMarks": "a teenager of about seventeen: flawless groomed skin, a sharp polished look beyond her years",
      "build": "tall, slender, long-limbed, model-like proportions with a long neck",
      "bearing": "chin lifted, hips set, slow confident stride, one hand always doing something with her hair or her phone",
      "face": "a sharp striking face with high cheekbones, a defined jaw, arched dark brows, almond dark eyes with a lifted outer corner and a full glossy mouth that curls easily into a smirk",
      "hairGrooming": "long, glossy, perfectly smooth dark brown hair past the shoulder blades with a deep side part; sharp, flawless makeup with winged liner and a glossy rose lip; gold hoop earrings",
      "wardrobeCategory": "designer popular-girl outfit",
      "wardrobe": "a fitted knee-length blush-pink knit dress, a quilted black designer handbag with a gold chain strap, gold hoop earrings, a slim gold bracelet, white platform sneakers",
      "silhouette": "a tall narrow figure in a fitted pink dress under a long fall of glossy hair, a black quilted bag on one shoulder",
      "wear": "new and chosen to be seen: the dress smooth with the small pulls of a fitted knit at the hips, the quilted bag unscuffed, the gold kept bright, the platform sneakers spotless"
    },
    "details": ["the quilted black designer handbag with its gold chain strap","the gold hoop earrings and the slim gold bracelet","the white platform sneakers"],
    "gender": "girl",
    "colors": [
      {
        "label": "SKIN",
        "hex": "#7A4E2F",
        "descriptor": "medium-dark brown skin, the same family tone as Clara",
        "derivedColor": true
      },
      {
        "label": "HAIR",
        "hex": "#2A1B14",
        "descriptor": "dark brown, glossy",
        "derivedColor": true
      },
      {
        "label": "EYES",
        "hex": "#2E2018",
        "descriptor": "dark brown",
        "derivedColor": true
      },
      {
        "label": "LIPS",
        "hex": "#C46A74",
        "descriptor": "glossy rose",
        "derivedColor": true
      },
      {
        "label": "DRESS",
        "hex": "#E9B7C0",
        "descriptor": "blush pink",
        "derivedColor": true
      },
      {
        "label": "BAG",
        "hex": "#161616",
        "descriptor": "black quilted leather",
        "derivedColor": true
      },
      {
        "label": "JEWELRY",
        "hex": "#C9A24B",
        "descriptor": "gold",
        "derivedColor": true
      }
    ]
  }
};
