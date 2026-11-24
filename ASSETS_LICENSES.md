# Asset licences

Third-party assets used on the LANDWOVEN site. Each entry records the original work, its author, where it was published, its licence and what was changed. The same attribution is shown on the site, in each photograph's caption. The machine-readable record is `src/content/photographs.ts`.

## Documentary photographs (Phase 6)

All four photographs were downloaded once from the source given below. The originals are kept outside the repository. Each one was cropped and resized to WebP at the widths listed, and its metadata (EXIF, XMP, ICC) was removed. Apart from the brightness lift noted for Gua Kajang, no colour grading, retouching, object removal or AI processing was applied.

### 1. Penang shophouses (Penang main plate)

| Field       | Record                                                                                                                    |
| ----------- | ------------------------------------------------------------------------------------------------------------------------- |
| Title       | Penang.Shophouse (VI)                                                                                                     |
| Author      | Supanut Arunoprayote                                                                                                      |
| Source      | Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Penang.Shophouse_(VI).jpg                                      |
| Licence     | CC BY 4.0 (Creative Commons Attribution 4.0 International)                                                                |
| Licence URL | https://creativecommons.org/licenses/by/4.0/                                                                              |
| Original    | 5933 × 3955 px JPEG                                                                                                       |
| Changes     | Cropped to 4:3 (x 60–4620, y 160–3580 of the original), framed to the left to reduce the parked car on the right; resized |
| Files       | `src/assets/photos/penang/penang-shophouses-{480,800,1200}.webp`                                                          |
| Shown       | Penang chapter, after the opening                                                                                         |

### 2. Five Foot Way in George Town (Penang five-foot-way discovery)

| Field           | Record                                                                                                                                     |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Title           | Five Foot Way in George Town , Penang                                                                                                      |
| Author          | LeonardKong                                                                                                                                |
| Source          | Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Five_Foot_Way_in_George_Town_,_Penang.jpg                                       |
| Original source | Flickr: https://www.flickr.com/photos/30216515@N05/8539730572 (licence confirmed by FlickreviewR on Commons)                               |
| Licence         | CC BY 2.0 (Creative Commons Attribution 2.0 Generic)                                                                                       |
| Licence URL     | https://creativecommons.org/licenses/by/2.0/                                                                                               |
| Original        | 2592 × 3888 px JPEG                                                                                                                        |
| Changes         | Cropped to 4:5 portrait (x 0–2592, y 420–3660 of the original), keeping the arches, the walkway's perspective and the tiled floor; resized |
| Files           | `src/assets/photos/penang/penang-five-foot-way-{480,800}.webp`                                                                             |
| Shown           | Penang chapter, as Plate 01·2 beside the historical beats (Phase 8A; until then inside the "The five-foot way" discovery panel)            |

### 3. Gua Kajang limestone rock shelter (Perak main plate)

| Field       | Record                                                                                                  |
| ----------- | ------------------------------------------------------------------------------------------------------- |
| Title       | Gua kajang limestone rock shelter                                                                       |
| Author      | Alagappan Ramanathan                                                                                    |
| Credit      | Alagappan Ramanathan (distributed via imaggeo.egu.eu), as the source requires                           |
| Source      | Imaggeo (European Geosciences Union): https://imaggeo.egu.eu/view/17327/                                |
| Licence     | CC BY 3.0 (Creative Commons Attribution 3.0 Unported)                                                   |
| Licence URL | https://creativecommons.org/licenses/by/3.0/                                                            |
| Original    | 5184 × 3456 px JPEG, taken 7 January 2023 (as recorded on the Imaggeo page)                             |
| Changes     | Cropped to a centred 4:3 (x 288–4896, full height); brightness raised slightly (×1.08, global); resized |
| Files       | `src/assets/photos/perak/perak-gua-kajang-{480,800,1200}.webp`                                          |
| Shown       | Perak chapter, beside Beat 03 "Beneath the limestone"; the epilogue, as the Perak memory                |

The photograph shows Gua Kajang, a limestone cave in the Lenggong Valley. It does not show Gua Gunung Runtuh, the cave where Perak Man was found, and the site does not present it as such: the chapter caption says Perak Man came from a different cave, Gua Gunung Runtuh, and the shorter epilogue caption names Gua Kajang alone. The title's spacing is normalised (the source shows a double space).

### 4. Kampung Baru, Kuala Lumpur, 2010 (Kuala Lumpur main plate)

| Field         | Record                                                                                                                                                                              |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Title         | Kampung Baru, Kuala Lumpur, 2010                                                                                                                                                    |
| Author        | Elisa.rolle                                                                                                                                                                         |
| Source        | Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Kampung_Baru,_Kuala_Lumpur,_2010.jpg                                                                                     |
| Licence       | CC BY-SA 4.0 (Creative Commons Attribution-ShareAlike 4.0 International)                                                                                                            |
| Licence URL   | https://creativecommons.org/licenses/by-sa/4.0/                                                                                                                                     |
| Original      | 3264 × 2448 px JPEG, taken 24 September 2010                                                                                                                                        |
| Changes       | Cropped to 4:3 (x 544–3264, y 0–2040 of the original); resized. Colours and overhead wires unchanged                                                                                |
| Adapted image | The cropped and resized photograph is licensed under CC BY-SA 4.0, https://creativecommons.org/licenses/by-sa/4.0/                                                                  |
| Files         | `src/assets/photos/kuala-lumpur/kuala-lumpur-kampung-baru-{480,800,1200}.webp`                                                                                                      |
| Shown         | Kuala Lumpur chapter, after the opening (Plate 03·1), and, from Phase 8A, the epilogue’s Kuala Lumpur memory (E·3); captioned "Kampung Baru, Kuala Lumpur · September 2010" in both |

ShareAlike applies to the adapted photograph only. It does not apply to the site's code or other content.

## Epilogue memory photographs (Phase 6)

These two photographs were added for the epilogue, as the Penang and Kuala Lumpur memories. _Phase 8A:_ photograph 6 now appears in the Kuala Lumpur chapter instead, and the Kuala Lumpur memory reuses the 2010 photograph (entry 4). The Perak memory reuses the Gua Kajang photograph (entry 3). Each was downloaded once from Wikimedia Commons, and its SHA-1 matches the one Commons records. The originals are kept outside the repository. Each was cropped to 4:3 and resized to WebP at 480, 800 and 1200 px (Lanczos, quality 78), and its metadata (EXIF, XMP, ICC, including GPS) was removed. No colour grading, retouching, object removal, compositing or AI processing was applied.

### 5. Early morning streets of Penang (Penang epilogue memory)

| Field           | Record                                                                                                                                                                                                      |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Title           | Early morning streets of Penang Malaysia-03 (24285319811)                                                                                                                                                   |
| Author          | Sheba_Also                                                                                                                                                                                                  |
| Source          | Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Early_morning_streets_of_Penang_Malaysia-03_(24285319811).jpg                                                                                    |
| Original source | Flickr: https://www.flickr.com/photos/shebalso/24285319811/ (licence confirmed by FlickreviewR 2 on Commons)                                                                                                |
| Licence         | CC BY-SA 2.0 (Creative Commons Attribution-ShareAlike 2.0 Generic)                                                                                                                                          |
| Licence URL     | https://creativecommons.org/licenses/by-sa/2.0/                                                                                                                                                             |
| Original        | 2130 × 1431 px JPEG, taken 23 December 2015; SHA-1 66b95228fa940359b5e02060dc187ab32de2cc75                                                                                                                 |
| Location        | Junction of Penang Street and China Street, George Town, Penang (from the source description)                                                                                                               |
| Changes         | The 15 px black border was removed by cropping to 4:3 (x 186–2050, y 16–1414 of the original; 1864 × 1398 px), keeping the street's vanishing perspective, the shophouse façades and the lamp post; resized |
| Adapted image   | The cropped and resized photograph is licensed under CC BY-SA 2.0, https://creativecommons.org/licenses/by-sa/2.0/                                                                                          |
| Files           | `src/assets/photos/penang/penang-street-junction-{480,800,1200}.webp`                                                                                                                                       |
| Shown           | Epilogue only, Penang memory, captioned "Penang Street at China Street, George Town, December 2015."                                                                                                        |

### 6. Kampung Baru, Kuala Lumpur, 2023 (Kuala Lumpur epilogue memory)

| Field       | Record                                                                                                                                                                                                                                                                                                       |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Title       | Kampung Baru, Kuala Lumpur 20230828 145020                                                                                                                                                                                                                                                                   |
| Author      | Wiki Farazi (Commons user, own work)                                                                                                                                                                                                                                                                         |
| Source      | Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Kampung_Baru,_Kuala_Lumpur_20230828_145020.jpg                                                                                                                                                                                                    |
| Licence     | CC0 1.0 (Creative Commons Zero, Public Domain Dedication); attribution not required, given anyway                                                                                                                                                                                                            |
| Licence URL | https://creativecommons.org/publicdomain/zero/1.0/                                                                                                                                                                                                                                                           |
| Original    | 3264 × 2448 px JPEG, taken 28 August 2023; SHA-1 7429c7e4c6eebc64030670e70ae20a70c14f844f                                                                                                                                                                                                                    |
| Changes     | Cropped to 4:3 (x 560–3080, y 60–1950 of the original; 2520 × 1890 px) to reduce the grassy foreground, keeping the houses, the field's edge and the skyline behind them; resized. No buildings or objects replaced, removed or added                                                                        |
| Files       | `src/assets/photos/kuala-lumpur/kuala-lumpur-skyline-2023-{480,800,1200}.webp`                                                                                                                                                                                                                               |
| Shown       | Kuala Lumpur chapter, as Plate 03·2 beside "A rising skyline" (Phase 8A: a 15:8 CSS frame on desktop, the full 4:3 on phones; no new file), captioned "Kampung Baru and Kuala Lumpur’s changing skyline, August 2023." No longer shown in the epilogue (it was the Kuala Lumpur memory, E·3, until Phase 8A) |

The caption makes no claim about the age or construction of the foreground houses.

ShareAlike for photograph 5 applies to that adapted photograph only. It does not apply to the site's code or other content.

## Cinematic documentary photographs (Phase 8C.2.3)

### 7. Aerial View of Lenggong, Perak (Perak landscape, cinematic plate)

| Field       | Record                                                                                                                                                                                                                                                       |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Title       | Aerial View of Lenggong, Perak, Malaysia Landscape                                                                                                                                                                                                           |
| Author      | Kz Chai (Pexels profile https://www.pexels.com/@uncommonbreed/)                                                                                                                                                                                              |
| Credit      | Kz Chai, Pexels (attribution is not required by the licence; given anyway)                                                                                                                                                                                   |
| Source      | Pexels: https://www.pexels.com/photo/aerial-view-of-lenggong-perak-malaysia-landscape-34087031/                                                                                                                                                              |
| Licence     | Pexels Licence. **Not** a Creative Commons licence                                                                                                                                                                                                           |
| Licence URL | https://www.pexels.com/license/                                                                                                                                                                                                                              |
| Acquired    | 24 November 2026, the original-size file from the page's free download; licence and photo page reconfirmed the same day                                                                                                                                      |
| Original    | 4000 × 2250 px JPEG (16:9), no embedded colour profile (sRGB), taken 17 September 2025 (as recorded on the Pexels page); SHA-256 ff7db7130fc77df91ce7936ff5cfce1a56501ba1f0b0a717e2f77dfab758e101. Kept outside the repository                               |
| Changes     | Resized only (Lanczos), uncropped, to AVIF (quality 60) and WebP (quality 80) at 480, 800, 1200, 1600 and 2400 px; metadata (EXIF) removed. No colour grading, retouching, object removal, compositing, upscaling or AI processing. The page crops it by CSS |
| Files       | `src/assets/photos/perak/perak-lenggong-aerial-{480,800,1200,1600,2400}.{avif,webp}`                                                                                                                                                                         |
| Shown       | Perak chapter, as Plate 02·1, the documentary photograph after the valley-floor landscape and before Beat 03 "Beneath the limestone" (a 2:1 frame on desktop, 4:3 on phones and tablets). Not shown in the epilogue                                          |

The Pexels Licence allows free use and modification, including on websites, and does not require attribution. It does not allow:

- showing identifiable people in a bad light or offensively;
- selling unaltered copies (for example as posters or prints);
- implying endorsement by people or brands in the image;
- redistributing or selling the photograph on other stock-photo or wallpaper platforms;
- using it as part of a trade mark, design mark, trade name, business name or service mark.

None of these applies here, and the photograph shows no identifiable people. It must not be offered for download as a stand-alone image.

The location is the photographer's own statement. The caption, "Lenggong, Perak, from the air. A causeway crosses the water beneath forested hills.", does not name the lake, call the hills limestone, link the view to the archaeological sites, or present it as the place shown in the 3D scene.
