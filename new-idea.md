# ไอเดียเว็บอื่น ๆ ที่เอา Codex CLI ไปต่อยอดได้

## 🎉 Build Status — เสร็จครบ 28/28 ✅

**Tabs ปัจจุบัน**: Image (5 intents), Storyboard, Sprite Sheet, Asset Pack (9 modes), Game Concept (14 modes)

**สร้างแล้ว** ✅:
- #1 Tileset Studio → Sprite Sheet (autotile-16, autotile-blob-47)
- #2 Item Icons → Asset Pack (mode: items)
- #3 NPC Portraits → Asset Pack (mode: characters)
- #4 Card Forge → Asset Pack (mode: cards)
- #5 Game Pitch Deck → Game Concept (mode: pitch-deck)
- #6 Dungeon Map → Game Concept (mode: dungeon-map)
- #7 Children's Book → Game Concept (mode: children-book)
- #8 Comic Strip → Game Concept (mode: comic-strip)
- #9 Album Cover → Game Concept (mode: album-cover)
- #10 Tarot Deck → Asset Pack (mode: tarot)
- #11 Brand Kit → Game Concept (mode: brand-kit)
- #12 Ad Campaign → Game Concept (mode: ad-campaign)
- #15 Flashcards → Asset Pack (mode: flashcards)
- #17 Coloring Book → Game Concept (mode: coloring-book)
- #18 Avatar Style Studio → Game Concept (mode: avatar-styles)
- #19 Tattoo Concept → Game Concept (mode: tattoo)
- #20 Wedding Stationery → Game Concept (mode: wedding)
- #21 D&D Session → Game Concept (mode: dnd-session)
- #22 Slide Deck → Game Concept (mode: slide-deck)
- #24 Mood Board → Asset Pack (mode: mood-board)
- #25 World Atlas → Game Concept (mode: world-atlas)
- #26 Mecha Designer → Asset Pack (mode: mecha)
- #27 Stickers → Asset Pack (mode: stickers)
- #13 Product Mockup → Image tab (intent: product-mockup, รับ reference + multi-scene)
- #14 Real Estate → Image tab (intent: room-restyle, รับ reference + multi-style)
- #16 Diagram → Image tab (intent: diagram)
- #23 Blog Hero → Image tab (intent: blog-hero)
- #28 Restaurant Menu → Asset Pack (mode: menu)

**ยังไม่ทำ** ⏳: ไม่มีแล้ว — ครบทั้ง 28 ไอเดียจาก new-idea.md

---

ตอนนี้เรามี 3 แถบในเว็บแล้ว:
1. **รูปภาพเดี่ยว** — text → 1 ภาพ
2. **Storyboard** — text → plan หลายฉาก → ภาพหลายฉากแบบขนาน
3. **Sprite Sheet** — text + (optional) reference → pixel-art sprite sheet PNG ภาพเดียว

จุดแข็งของ Codex CLI ที่ทำให้น่าใช้กว่าการต่อ image-gen API ตรง ๆ:
- เป็น **agent** — วางแผน → สร้างภาพ → ตรวจสอบ → ปรับ → เซฟไฟล์ ได้ในก้อนเดียว
- รับ input หลายแบบ (text, image reference, JSON config) แล้ว **rea­son** ก่อนค่อยเรียก image tool
- คืน output เป็น **structured data** ได้ (JSON plan, multi-file output) ไม่ใช่แค่ภาพดิบ
- ทำงานหลายขั้นตอนในคราวเดียว — เหมาะกับงานที่ต้อง **คงความ consistent ข้ามภาพหลายใบ**

ไอเดียด้านล่างเลือกเฉพาะที่ leverage จุดแข็งเหล่านี้ ไม่ใช่แค่ wrapper ของ image API

---

## 🎮 Game Development

### 1. Tileset Studio
ผู้ใช้บอก theme (เช่น "ทุ่งหญ้าเวทมนตร์", "ดันเจี้ยนน้ำแข็ง") → Codex สร้างชุด tile แบบ **autotile-ready** ครบทุกมุม (16 หรือ 47 tiles แบบ Wang/Blob) ใน sprite sheet เดียว ใช้ใน Tiled / Godot / Unity ได้เลย
- จุดเด่น: Codex ต้อง reason ว่ามุม/ขอบ/ภายในต้องเข้ากันแบบไหน เพื่อให้ tile ต่อกันสนิท
- ออปชัน: 16/47-tile mode, tile size, transition กับ tileset อื่น

### 2. Item Icon Library
ผู้ใช้พิมพ์รายการของ ("longsword, healing potion, mythril ring, ...") → Codex สร้าง icon ทั้งหมดในแผ่น sheet เดียว **สไตล์เดียวกัน** ขนาดเท่ากัน frame เท่ากัน
- จุดเด่น: ความ consistent ข้าม icon หลาย ๆ ตัวคืองานที่ Codex agent เก่งกว่าการเรียก image API ทีละครั้ง
- ออปชัน: outline style, palette, frame ornament

### 3. NPC / Party Portrait Set
ใส่รายชื่อตัวละคร + บุคลิกสั้น ๆ → Codex สร้างชุดภาพ portrait แนว visual novel / RPG dialogue ที่ใช้ palette + lighting + framing เดียวกันทั้ง party
- จุดเด่น: Codex จำ design ของแต่ละตัว แล้วยังสร้าง expression หลายแบบ (neutral / angry / smiling) ให้แต่ละคนได้
- ออปชัน: จำนวนตัวละคร, จำนวน expression ต่อคน, art direction (anime / oil-painted / pixel)

### 4. Card Game Art Forge
TCG/CCG card factory — input ชื่อการ์ด + พลัง + flavor text → Codex สร้างภาพประกอบ + วาง frame ตาม rarity + ใส่กล่อง stat
- จุดเด่น: ผูก data → art ให้ตรงกัน เช่น การ์ด "Volcanic Dragon" + 8/8 → ภาพมังกรไฟดุ ๆ + กรอบสีแดง legendary
- ออปชัน: rarity tier, frame template, set theme

### 5. Game Pitch Deck Generator
พิมพ์ pitch สั้น ๆ ของเกม (1-2 ย่อหน้า) → Codex จัดเป็น **concept package**: key art 1 ภาพ + environment 4 ภาพ + character 3 ภาพ + UI mock 1 ภาพ พร้อม short copy ของแต่ละสไลด์
- จุดเด่น: agent วางแผนเองว่าควรมี asset อะไรบ้างให้ pitch ดูครบ ไม่ใช่แค่สร้างภาพเปล่า ๆ
- ออปชัน: ความยาว deck, art direction, target genre

### 6. Procedural Dungeon Map Maker
สำหรับ tabletop RPG — input "ดันเจี้ยน 8 ห้อง มีกับดัก 2, ห้องบอสในสุด, สไตล์ดั้งเดิม" → Codex สร้าง **top-down map** + ตำนานสั้น ๆ ของแต่ละห้อง + รายการ encounter
- จุดเด่น: ใช้ทั้งความสามารถวางแผน (room layout) และวาดภาพในขั้นตอนเดียว

---

## 📖 Storytelling & Content

### 7. Children's Book Illustrator
input เรื่องสั้น 1-2 หน้า → Codex แบ่งเป็นหน้า ๆ → สร้างภาพประกอบทุกหน้า **โดยรักษาตัวละคร/สไตล์ให้เหมือนกัน**
- ต่างจาก Storyboard ที่มีอยู่: เน้น character continuity เข้มข้นกว่า + มีออปชัน export เป็น PDF พร้อมพิมพ์
- ออปชัน: ช่วงอายุเด็ก, ภาษา, สไตล์ภาพ (watercolor / cutout / ลายเส้น)

### 8. Comic / Manga Panel Studio
input เรื่อง → Codex จัด panel layout (3-panel, 4-koma, 6-panel แบบมังงะ) + สร้างภาพแต่ละ panel + วาง speech bubble + lettering
- จุดเด่น: agent ตัดสินใจ pacing ของเรื่อง ว่า panel ไหนควรเล็ก/ใหญ่/zoom in
- ออปชัน: orientation (เว็บตูน vertical / มังงะ R-to-L / ตะวันตก L-to-R)

### 9. Album / EP Cover Pack
input track list + mood → Codex สร้าง cover + back cover + 1-2 single artwork + Spotify canvas (vertical) ที่ **ใช้ palette + typography concept เดียวกัน**
- เหมาะกับศิลปินอินดี้ที่อยากได้ visual identity ครบเซ็ตแต่งบน้อย

### 10. Tarot / Oracle Deck Designer
input theme (เช่น "ดอกไม้ 4 ฤดู", "สัตว์ป่าแอฟริกา") → Codex สร้าง deck 22 หรือ 78 ใบในสไตล์เดียวกัน + คำอธิบายความหมายแต่ละใบ
- จุดเด่น: Codex รักษา **symbolic system** ของ tarot ขณะ reskin ตามธีม

---

## 🛍️ Marketing & Branding

### 11. Brand Kit Generator
input ชื่อแบรนด์ + ธุรกิจ + adjective 3 ตัว → Codex สร้าง logo + variation (แนวนอน, แนวตั้ง, square, monochrome) + favicon + business card mockup + social avatar — ทั้งหมด consistent
- จุดเด่น: ถ้าใช้ image API ตรง ๆ จะได้ภาพแยกที่ไม่เข้ากัน Codex สามารถวางแผน "logo system" ก่อน

### 12. Ad Campaign Creative
input แคมเปญ + target → Codex สร้าง creative หลายขนาด: 1:1 (Instagram feed), 9:16 (Story/Reel), 16:9 (YouTube), 1.91:1 (FB), banner — ใช้ key visual + tagline เดียวกันแต่ปรับ composition ให้เหมาะแต่ละขนาด

### 13. Product Mockup Studio
upload รูปสินค้า (พื้นหลังขาว) + เลือก scene ("ในร้านกาแฟ", "บนโต๊ะทำงาน Nordic", "ตลาดญี่ปุ่นยามค่ำ") → Codex composite สินค้าเข้ากับ scene ที่สร้างขึ้นใหม่ ทำได้หลาย scene พร้อมกัน
- ใช้ feature reference image ที่เพิ่งทำ

### 14. Real Estate Visual Enhancer
input รูปห้องว่าง ๆ + รูปภาพ → Codex สร้างภาพห้องที่ตกแต่งแล้วในหลายสไตล์ (Scandi / Loft / Japandi / Mid-century) เพื่อให้ลูกค้าเห็นไอเดียก่อนตัดสินใจ

---

## 🎓 Education & Learning

### 15. Visual Vocabulary / Flashcard Maker
input คำศัพท์ภาษาอังกฤษ/ญี่ปุ่น/จีน + ระดับ → Codex สร้างการ์ดแต่ละใบที่มีภาพ context + คำ + ตัวอย่างประโยค
- ดีกว่าเดิมตรงที่ภาพ context ช่วย memory retention มากกว่ารูป generic stock

### 16. Concept-to-Diagram
input คำอธิบายแนวคิด ("วงจรน้ำในธรรมชาติ", "วิธีทำงานของเซลล์ประสาท") → Codex สร้างแผนภาพ educational + label ครบ พร้อมใช้ในสไลด์เรียน
- จุดเด่น: agent reason ก่อนว่า diagram ควรมี element อะไรถึงจะอธิบายได้ครบ

### 17. Coloring Book Builder
input theme + อายุ + จำนวนหน้า → Codex สร้าง outline ขาว-ดำ พร้อมพิมพ์เป็น A4 → export PDF
- ตลาดมีจริง พ่อแม่ซื้อให้ลูก / ครูใช้ในห้องเรียน

---

## 🧑‍🎤 Personal & Lifestyle

### 18. Avatar Style Studio
ผู้ใช้อธิบายตัวเองครั้งเดียว (หรืออัปโหลดรูป) → Codex สร้างชุด avatar ในหลายสไตล์: anime / pixel / oil painting / studio ghibli-vibe / vaporwave
- มี gallery + ปุ่มดาวน์โหลดทุกขนาด (round profile, banner, sticker)

### 19. Tattoo Concept Lab
input concept + body part + size → Codex สร้างหลายดราฟต์ในสไตล์ต่าง ๆ (fineline / traditional / blackwork / watercolor) + render mockup บนผิวเพื่อดูขนาดจริง

### 20. Wedding Stationery Set
input ชื่อคู่บ่าวสาว + ธีม + วันที่ → Codex สร้าง invite + save-the-date + menu card + thank-you card + table number ในสไตล์ใบเดียวกัน พร้อม print

### 21. D&D Session Prep Buddy
DM กรอก outline ของ session ("PC เข้าหมู่บ้านชายแดน, มี NPC พ่อค้าและบาทหลวง, มีโจรซุ่มอยู่ในป่า") → Codex สร้าง: แผนที่หมู่บ้าน + NPC portrait + token ใช้บน VTT + ภาพ key item
- ตลาดเฉพาะกลุ่ม แต่ DM ยอมจ่ายสูงเพราะประหยัดเวลา prep

---

## ⚙️ Productivity Tools

### 22. Slide Deck Illustrator
paste outline ของ presentation → Codex generate ภาพประกอบที่ match แต่ละ slide **โดยใช้ visual language เดียวกันทั้ง deck**
- export เป็น PNG set พร้อมแปะใน Keynote/Slides หรือเป็น .pptx เลย

### 23. Blog Hero Image Picker
paste บทความ → Codex อ่าน → เสนอ hero image 4-6 แบบที่ match บทความ พร้อม alt text ที่เหมาะ SEO

### 24. Mood Board Builder
input concept ("คาเฟ่ลับในย่านเก่าโตเกียว", "งานแต่งริมทะเลกรีก") → Codex สร้าง mood board 9-12 ภาพที่ดูเหมือนเก็บมาจากแหล่งเดียวกัน + palette swatch + typography sample

---

## 💡 Niche / Fun

### 25. Fictional World Atlas
input lore โลกแฟนตาซีสั้น ๆ → Codex สร้าง: world map + 3-4 region maps (zoom-in) + 2 city layouts + flag/heraldry ของแต่ละ faction
- เหมาะกับนักเขียนนิยาย worldbuilder

### 26. Mecha Designer
input นักบิน + ภารกิจ + style era ("60s anime", "modern tactical") → Codex สร้าง mecha concept + 3 weapon variants + cockpit interior + scale comparison กับมนุษย์

### 27. Custom Sticker / Emoji Pack
theme + จำนวน → Codex สร้าง sticker pack 16-32 ตัวในสไตล์เดียวกัน export เป็น Telegram sticker pack format / LINE / Discord emoji

### 28. Restaurant Menu Visualizer
ร้านอาหารใส่เมนูเป็น text → Codex สร้างภาพอาหารแต่ละจาน + ออกแบบ menu layout พร้อม print เป็น A4/A3
- ภาพอาหาร AI-generated ดี-ไม่ดีให้ลูกค้าเลือก แต่ของจริงต้องตรงกับสไตล์

---

## 📐 Pattern ที่เห็นซ้ำในทุกไอเดีย

ส่วนใหญ่ใช้ pattern เดียวกับสิ่งที่เราทำใน Storyboard:

1. **Plan API**: text input → Codex คิด structure → คืน JSON ของ "ต้องสร้างภาพอะไรบ้าง"
2. **UI ให้แก้ plan**: ผู้ใช้ปรับ text แต่ละ item ก่อนยืนยัน
3. **Generate API (parallel)**: fan-out ยิง image gen หลายภาพพร้อมกัน
4. **Display + export**: รวม assets เป็น downloadable bundle (zip / PDF)

แปลว่าโค้ดที่เขียนไว้ตอนนี้ (`generateStoryboardPlanWithCodex` + `generateImageWithCodex` + parallel client fan-out) **เป็น primitive ที่ใช้ซ้ำได้ทุกไอเดียด้านบน** แค่เปลี่ยน prompt template + UI form

---

## 🎯 ที่น่าทำต่อในเว็บนี้ (recommendation)

ถ้าจะต่อจากที่มีอยู่แล้ว ขอแนะนำ 3 อย่าง — ใช้แรงเขียนเพิ่มน้อย เพราะ infra ทำไว้แล้ว:

1. **Tileset Studio** — เพิ่มแถบใหม่ ใช้ pattern เดียวกับ Sprite Sheet แค่เปลี่ยน layout description ให้บังคับ autotile grid (ตลาดเกมอินดี้)
2. **Children's Book Illustrator** — reskin Storyboard ให้รักษา character ระหว่างฉากเข้มข้นกว่า + export PDF (ตลาดพ่อแม่/ครู)
3. **Brand Kit Generator** — concept ใหม่แต่ใช้ pattern Plan + Parallel เดิม สร้าง logo system ของแบรนด์ (ตลาด solopreneur)

ทั้งสามอย่างใช้โครง `plan → review → parallel generate` ที่มีอยู่แล้ว เพิ่มเฉพาะ prompt + UI form เป็นหลัก

---

## 🎉 Build Status — Round 2 ทำเสร็จครบ 36/36 ✅

**Tabs ทั้งหมด** (7): Image, Storyboard, Sprite Sheet, Asset Pack, Game Concept, **Refiner** (ใหม่), **Auditor** (ใหม่)

**Round 2 เพิ่มเติม** (ทำแล้วทุกตัว): #29 Loot, #30 Visual Novel, #31 FX, #32 Manga Sheet, #33 Multi-Platform, #34 Boss Phases, #35 Voxel, #36 Webtoon, #37 Music Video, #38 Audiobook, #39 Poetry, #40 Newsletter, #41 Crowdfunding, #42 Restaurant Identity, #43 SaaS Landing, #44 Event Kit, #45 Anatomy, #46 History Timeline, #47 Lab Procedure, #48 Outfit Lookbook, #49 Hairstyle, #50 Workout, #52 Travel, #53 Gig Poster, #54 Sports Team, #55 Dice/Tokens, #57+#58 Field Guide, #59 Greeting Cards, #61 Evolution, #62 A/B Variants, #63 Changelog, **#60 Refiner (tab ใหม่)**, **#64 Auditor (tab ใหม่)**

**ครอบคลุมโดยโหมดเดิมโดยไม่ต้องสร้างซ้ำ**:
- #51 Recipe Plate → Asset Pack `menu` mode
- #56 Vinyl Label → Game Concept `album-cover` mode



ไอเดียรอบสองที่คิดต่อจาก 28 ตัวแรก ส่วนใหญ่ยัง "fit" ใน 5 tab ที่มีอยู่แล้ว เป็น mode ใหม่ของ Asset Pack หรือ Game Concept ส่วนที่จำเป็นต้องเพิ่ม pattern ใหม่จะระบุชัด

### 🎮 Game Development (เพิ่ม)

#### 29. Loot Table Forge
RPG random loot — ผู้ใช้ใส่ rarity tiers (common / rare / epic / legendary) + theme → Codex สร้างชุด item ตาม tier แต่ละ tier ใช้ palette + frame ornament ต่างกัน
- จุดเด่น: Codex รู้ convention ของเกมว่า legendary ต้องโดดเด่นกว่า common — เลือก color glow + intricate detail ให้เหมาะกับ rarity เอง
- รวมที่ไหน: Asset Pack mode ใหม่ "loot" (เพิ่ม `rarity` field)

#### 30. Visual Novel Asset Pack
ครบเซ็ต assets สำหรับเกม VN: ตัวละคร 4-6 คน × หลาย expression (neutral/smile/angry/surprised/sad/blush) + background 4-6 ที่ + UI dialogue box ในสไตล์เดียวกัน
- จุดเด่น: ตัวละครเดียวกันในหลาย expression คือจุดที่ Codex agent วาง character bible ก่อนค่อย generate ดีกว่า image API ตรง ๆ
- รวมที่ไหน: Game Concept mode ใหม่ "visual-novel" (plan → cast bible → fan-out)

#### 31. Particle FX Reference Sheet
ผู้ใช้ระบุ effect (ระเบิด, ยิงเวทย์, สมอกแมจิก) → Codex สร้าง reference frames 6-12 frames แสดง keyframe ของเอฟเฟกต์ + แนะนำ blend mode
- จุดเด่น: ใช้สำหรับ artist ทำ sprite sheet เอฟเฟกต์ต่อ — Codex ช่วย break down ขั้นตอนของเอฟเฟกต์
- รวมที่ไหน: Sprite Sheet เพิ่ม layout option "fx-frames" — เหมือน animation strip แต่ prompt บังคับ "explosion / cast / impact" pattern

#### 32. Manga / Anime Character Model Sheet
ตัวละครหนึ่ง → sheet ใหญ่หนึ่งภาพแสดง front / 3/4 / side / back + 4 expressions + 2 signature poses + 1 outfit detail close-up
- จุดเด่น: model sheet มาตรฐาน animation studio — Codex บังคับ proportions consistent ระหว่าง view ได้ดีกว่า individual generations
- รวมที่ไหน: Sprite Sheet layout ใหม่ "model-sheet" (grid 3×3 หรือ 4×3 ที่กำหนด cell semantics ชัด)

#### 33. Game Cover Multi-Platform
key art ของเกม 1 อัน → recompose ให้เหมาะกับ Steam capsule (size ต่าง ๆ), Switch eShop banner, mobile icon, Epic launcher artwork — ใช้ key visual เดียวกัน
- จุดเด่น: คล้าย Ad Campaign แต่เฉพาะแพลตฟอร์มเกม — ขนาด/ratio ของ store banner แต่ละเจ้าต่างกันมาก
- รวมที่ไหน: Game Concept mode ใหม่ "game-store" (extension ของ ad-campaign สำหรับ store assets เฉพาะ)

#### 34. Boss Phase Reveals
ผู้ใช้ออกแบบบอส → Codex generate form 1 (ปกติ) → form 2 (โกรธ พลังเปล่งออก) → final form (transcendent) ใช้ตัวละครเดียวกันแต่ design evolve
- จุดเด่น: "evolution chain" ของตัวเดียว — เหมือน Pokemon evolution; Codex ต้อง trace identity ผ่านการเปลี่ยน
- รวมที่ไหน: Game Concept mode ใหม่ "boss-phases" (3-5 stages ของตัวเดียวกัน)

#### 35. Voxel / Cube Aesthetic Pack
extends Sprite Sheet สำหรับเกมแนว voxel (Minecraft / Crossy Road) — chunky 3D-look pixel art + isometric view
- จุดเด่น: voxel art คนละ aesthetic กับ pixel art ทั่วไป ต้อง prompt ต่าง
- รวมที่ไหน: Sprite Sheet เพิ่ม style preset "voxel" + layout "isometric"

---

### 📖 Storytelling & Content (เพิ่ม)

#### 36. Webtoon Vertical Strip
story → vertical scrolling comic ในแนว Webtoon ออปติไมซ์สำหรับ mobile reading — gutter น้อย panel zoom-in ที่ moments สำคัญ
- ต่างจาก Comic Strip ที่มีอยู่: layout vertical strip ยาว ๆ ไม่ใช่ panel grid; pacing ออกแบบสำหรับ scroll
- รวมที่ไหน: Game Concept mode ใหม่ "webtoon"

#### 37. Music Video Storyboard
เนื้อเพลง + mood + duration → Codex แบ่งเป็น beats (intro / verse / chorus / bridge / outro) → frame-by-frame storyboard พร้อมข้อเสนอ shot type แต่ละ frame
- จุดเด่น: Codex ฟัง pacing ของเพลงและจัด composition ตาม beat ได้ — bridge ของเพลงมัก slow-motion / introspective
- รวมที่ไหน: Game Concept mode ใหม่ "music-video"

#### 38. Audiobook Chapter Cards
หนังสือ + รายชื่อบท → ปกหลัก + chapter divider art ทุกบท ใช้สไตล์เดียวกัน
- จุดเด่น: นักเขียน self-pub อยากได้ visual identity ครบเซ็ตแต่ไม่มีทุน hire designer
- รวมที่ไหน: Game Concept mode ใหม่ "audiobook" (extension ของ album-cover)

#### 39. Visual Poetry Book
รวมบทกวี → ภาพประกอบทุกบท เน้น mood ของบทไม่ใช่ literal interpretation
- จุดเด่น: poetry illustration ต้อง abstract / interpretive — ไม่ใช่แค่วาดสิ่งที่บทพูดถึง Codex ตีความได้
- รวมที่ไหน: Game Concept mode ใหม่ "poetry" (ต่างจาก children-book ตรงระดับ abstraction)

---

### 🛍️ Marketing & Branding (เพิ่ม)

#### 40. Email Newsletter Header Pack
แบรนด์ + content theme → 12-week pack ของ email header เปลี่ยนภาพแต่ใช้ visual identity เดียวกัน
- จุดเด่น: brand consistency ข้าม 12 ภาพคือจุดที่ Codex ดีกว่า ad-hoc
- รวมที่ไหน: Game Concept mode ใหม่ "email-pack"

#### 41. Crowdfunding Campaign Visuals
brief Kickstarter / Indiegogo → hero image + tier reward illustrations + stretch goal arts + update banners
- จุดเด่น: ครีเอเตอร์ครีเอเตอร์ขายโปรเจกต์ตัวเอง ต้อง visual story ครบ
- รวมที่ไหน: Game Concept mode ใหม่ "crowdfunding"

#### 42. Restaurant Identity Pack
ร้านอาหารใหม่ → logo + signage mockup + menu cover + uniform mockup + interior mood + flyer ทั้งหมด consistent
- ต่อยอดจาก Restaurant Menu (#28) ที่ทำเฉพาะ dish photography — อันนี้คือ identity ครบเซ็ต
- รวมที่ไหน: Game Concept mode ใหม่ "restaurant-identity" (เป็น Brand Kit เฉพาะร้านอาหาร)

#### 43. SaaS Landing Hero Pack
อธิบายฟีเจอร์ของผลิตภัณฑ์ → screenshot mockups + hero illustrations สำหรับ landing page section ต่าง ๆ ในสไตล์ tech ปัจจุบัน
- จุดเด่น: founder-led startups อยากได้ landing page เร็วโดยไม่ต้องจ้าง designer
- รวมที่ไหน: Game Concept mode ใหม่ "saas-landing"

#### 44. Conference / Event Visual Kit
event details (ชื่อ / theme / date / speakers) → banner + booth backdrop + name tag + slide template + social header — consistent
- รวมที่ไหน: Game Concept mode ใหม่ "event-kit"

---

### 🎓 Education & Learning (เพิ่ม)

#### 45. Anatomy Illustration Set
ระบบในร่างกาย (ระบบประสาท, หัวใจ, กล้ามเนื้อ ฯลฯ) → labeled medical-style plates พร้อมสำหรับสอน
- จุดเด่น: ต้อง accuracy ระดับ medical illustration — Codex สามารถ research ก่อนวาดได้ใน agent loop
- รวมที่ไหน: Game Concept mode ใหม่ "anatomy"

#### 46. Visual History Timeline
ยุค + รายชื่อเหตุการณ์ → illustrated timeline strip ใช้สไตล์ภาพเดียวกันตลอด
- จุดเด่น: ครู/นักเรียนต้องการ visual aid ที่ "อ่านรู้ลำดับเวลา" ไม่ใช่แค่รายภาพแยก
- รวมที่ไหน: Game Concept mode ใหม่ "history-timeline"

#### 47. STEM Lab Procedure Steps
อธิบายการทดลอง → step-by-step diagrams (ไม่ใช่ภาพถ่าย — ภาพประกอบ educational) สำหรับใส่ในเอกสารทดลอง
- รวมที่ไหน: Image tab + intent ใหม่ "lab-procedure" หรือ Game Concept mode "lab-steps"

---

### 🧑‍🎤 Personal & Lifestyle (เพิ่ม)

#### 48. 30-Day Outfit Lookbook
รายการเสื้อผ้าในตู้ → 30 outfit combinations ที่ผสมเสื้อ/กางเกง/รองเท้าได้จริง mockup บนหุ่น
- จุดเด่น: capsule-wardrobe community อยากเห็นว่ามิกซ์ได้กี่แบบ; Codex บังคับ palette ของเสื้อจริง ๆ
- รวมที่ไหน: Game Concept mode ใหม่ "outfit-lookbook"

#### 49. Hairstyle Portfolio
อัปโหลดรูปหน้า + ระบุ hair texture/length → ทรงผม 8-12 แบบที่เหมาะกับใบหน้านั้น mockup บนคนเดิม
- จุดเด่น: ลูกค้าร้านตัดผม / ตัวเอง preview ก่อนตัดจริง
- รวมที่ไหน: Image tab intent ใหม่ "hairstyle-mockup" (รับ reference + multi-variation เหมือน room-restyle)

#### 50. Workout Form Reference
รายชื่อท่าออกกำลังกาย → ภาพ proper form มุมมอง 2-3 angle (front + side) ต่อท่า ใส่ลูกศรชี้ key cue
- รวมที่ไหน: Asset Pack mode ใหม่ "workout-forms" (entry: ชื่อท่า + กล้ามเนื้อหลัก + key cues)

#### 51. Recipe Plate Photography Pack
แผน 7 วัน อาหาร 3 มื้อ → 21 magazine-quality plate shots ใช้ table styling เดียวกัน
- ต่อยอด Restaurant Menu (#28) แต่ scope ของ home-cook content creator
- รวมที่ไหน: Asset Pack mode menu (มีอยู่แล้ว) — แต่อาจเพิ่ม preset "weekly meal plan" ที่ default styling

#### 52. Travel Itinerary Mood Boards
รายละเอียดทริป (ปลายทาง + วันต่อวัน) → daily mood board ของแต่ละวัน 3-5 ภาพ/วัน
- รวมที่ไหน: Game Concept mode ใหม่ "travel-itinerary"

---

### 💡 Niche / Fun (เพิ่ม)

#### 53. Concert / Gig Poster Generator
ชื่อวง + venue + วันที่ + แนวเพลง → poster ในสไตล์ที่เลือก (psychedelic / metal / minimalist / punk)
- รวมที่ไหน: Image tab intent ใหม่ "gig-poster" หรือ Game Concept mode ใหม่ "gig-poster-pack" (รวม social variants)

#### 54. Sports Team Identity Pack
ชื่อทีม + กีฬา + เมือง → logo + jersey mockup (home/away) + mascot + banner + helmet design
- รวมที่ไหน: Game Concept mode ใหม่ "sports-team"

#### 55. Custom Dice / Token Designer
ระบบเกม → custom dice faces (d6 / d20) + token sets + counter chips ในธีมที่กำหนด
- รวมที่ไหน: Asset Pack mode ใหม่ "dice-tokens"

#### 56. Vinyl Record Label A/B Side
ปกอัลบั้ม → A-side label + B-side label art ในสไตล์เดียวกัน + sticker pack
- ต่อยอด Album Cover (#9) แต่ลึกลงไประดับ vinyl release
- รวมที่ไหน: Game Concept mode album-cover (มีอยู่) — เพิ่ม role "vinyl-label-a" / "vinyl-label-b"

#### 57. Botanical / Field Guide Plate
ระบุ species (พืช, สัตว์, แมลง) → museum-quality scientific illustration plate พร้อม label ส่วนต่าง ๆ + scale bar
- จุดเด่น: ความ accuracy ของ scientific illustration — Codex research ก่อนวาด
- รวมที่ไหน: Asset Pack mode ใหม่ "field-guide"

#### 58. Fictional Creature Field Guide
สิ่งมีชีวิตในจินตนาการ → field-guide entry: full body + anatomy detail + scale comparison + habitat
- จุดเด่น: worldbuilders / authors ต้องการ reference ตัวเองสร้างขึ้น
- รวมที่ไหน: ขยาย #57 หรือ World Atlas mode ที่มีอยู่

#### 59. Greeting Card Library
รายการโอกาส (วันเกิด / แต่งงาน / สมรส / ขอบคุณ / hello) → matching card set ในสไตล์เดียวกัน
- รวมที่ไหน: Game Concept mode ใหม่ "greeting-cards"

---

### ⚙️ Pattern-based / Codex-Chain (ใหม่ — pattern ที่ยังไม่ได้ใช้)

#### 60. Iterative Refiner
generate ภาพ → Codex critique ตัวเอง → refine → loop จนได้ผลตามเกณฑ์ที่ user กำหนด — ใช้ Codex agent เต็มสูบ
- ต่างจากที่เคยทำ: ตอนนี้ทุก tab เป็น 1-shot generation ไม่มี feedback loop
- pattern ใหม่: agent loop with self-critique
- รวมที่ไหน: ต้องเป็น tab ใหม่ "Refiner" — UI แสดง generation history + diff

#### 61. Asset Evolution Timeline
ระบุสิ่งใดสิ่งหนึ่ง (ตัวละคร, brand, building) + timeline (year 1, year 5, year 20) → Codex generate ภาพแสดงพัฒนาการตามเวลา รักษา identity
- pattern: ใกล้กับ children-book character continuity แต่ explicit ของการ "เปลี่ยนตามเวลา"
- รวมที่ไหน: Game Concept mode ใหม่ "evolution-timeline"

#### 62. A/B Variant Generator
prompt เดียว → 4-6 variants แต่ละแบบเปลี่ยน 1 axis (palette / framing / mood) — สำหรับ designer test ก่อนเลือก
- pattern: 1 prompt × N constrained variations (ต่างจาก scenes/styles ที่ user ระบุ)
- รวมที่ไหน: Image tab intent ใหม่ "ab-variants"

#### 63. Visual Changelog
เปลี่ยนแปลงของแอพ/ผลิตภัณฑ์ → illustrated changelog cards 1 ใบ/feature สำหรับ release notes
- รวมที่ไหน: Game Concept mode ใหม่ "changelog"

#### 64. Style Guide Enforcer
upload ภาพหลายใบ + describe brand style → Codex review ทุกใบและรายงานว่าใบไหน "off-brand" + ข้อเสนอแก้
- pattern ใหม่: image-as-input → agent review → text/JSON report (ไม่ใช่ generate ภาพ — แค่ AI quality check)
- รวมที่ไหน: tab ใหม่ "Brand Auditor" — UI แสดง gallery + per-image feedback

---

## 🎯 รอบ 2 — ตัวที่น่าทำต่อมากสุด (recommendation)

ถ้าต้องเลือกขยายต่อจาก infra เดิม 3 ตัวที่ ROI สูงสุด:

1. **#30 Visual Novel Asset Pack** — ตลาด indie game / VN dev ใหญ่; reuse Game Concept plan + Asset Pack character mode (มี expressions ต่อตัว)
2. **#60 Iterative Refiner** — เปลี่ยนเกมจาก 1-shot เป็น agent loop เต็มสูบ; differentiator ที่ไม่มีใน image-gen API ตรง ๆ
3. **#42 Restaurant Identity Pack** — ตลาด small business + reuse pattern Brand Kit + Menu ที่มีอยู่แล้ว

**ตัวที่ปฏิเสธทำ** — ไอเดียที่ดูดีแต่อาจทำซ้ำกับที่มี:
- #44 Event Kit ซ้ำกับ Wedding Stationery + Brand Kit อยู่แล้ว
- #50 Workout Form อาจไปอยู่ Asset Pack characters mode ได้โดยไม่ต้องเพิ่ม mode
- #53 Gig Poster อาจใช้ Image tab + custom prompt ได้เพียงพอ ไม่ต้อง mode ใหม่

**Pattern ใหม่ที่คุ้มลงทุน infra**:
- agent self-critique loop (#60) เปิดทางให้ tab ใหม่อีกหลายแบบ
- image-as-input → text report (#64) ใช้ Codex อีกรูปแบบที่ยังไม่ได้ทำ
