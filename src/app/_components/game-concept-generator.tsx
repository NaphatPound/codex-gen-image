"use client";

import { useState } from "react";
import type { GameConceptMode } from "@/lib/game-concept-prompt";

type AssetRunStatus = "pending" | "loading" | "done" | "error";

type Asset = {
  index: number;
  role: string;
  title: string;
  description: string;
  imagePrompt: string;
  runStatus: AssetRunStatus;
  imageUrl?: string;
  errorMessage?: string;
  errorLog?: string;
};

type PlanStatus = "idle" | "planning" | "ready" | "error";

type PlanResponse = {
  conceptId: string;
  mode: GameConceptMode;
  title: string;
  brief: string;
  assets: {
    index: number;
    role: string;
    title: string;
    description: string;
    imagePrompt: string;
  }[];
};

const MODES: {
  value: GameConceptMode;
  label: string;
  hint: string;
  placeholder: string;
}[] = [
  {
    value: "pitch-deck",
    label: "Game Pitch Deck",
    hint: "concept package สำหรับขายไอเดียเกม",
    placeholder:
      "เช่น: เกม top-down action-RPG ในเมืองมหัศจรรย์ลอยฟ้า ผู้เล่นเป็นช่างซ่อมเครื่องจักรไอน้ำที่ค้นพบความลับใต้เมือง สไตล์ Ghibli ผสม Bastion โทนอบอุ่น สนุกกับการเดินสำรวจ",
  },
  {
    value: "dungeon-map",
    label: "Dungeon Map (TTRPG)",
    hint: "แผนที่ดันเจี้ยน + ฉาก + NPC สำหรับ session D&D",
    placeholder:
      "เช่น: ดันเจี้ยนใต้ดินวัดเก่าแก่ 6 ห้อง: ทางเข้าทรุดโทรม, ห้องสวดมนต์ที่มีโจร 4 คน, ห้องสมุดผีดุ, ห้องบ่อน้ำมนตร์, ห้องบอสเป็นปุโรหิตผีดิบ, ห้องซ่อนของมีค่าหลังบอส โทน gothic horror",
  },
  {
    value: "children-book",
    label: "Children's Book",
    hint: "หนังสือนิทานเด็กพร้อมภาพประกอบทุกหน้า",
    placeholder:
      "เช่น: เด็กผู้ชายชื่อมิน อายุ 6 ขวบ ผมสีดำตัดสั้น ใส่เสื้อยืดสีเหลือง ออกตามหาแมวเปอร์เซียสีขาวชื่อพุดดิ้งของเขาที่หายไปในตลาดนัดยามเย็น พบกับสัตว์ตัวอื่น ๆ ระหว่างทาง สุดท้ายเจอพุดดิ้งกำลังกินปลาย่างหน้าร้าน สไตล์ภาพ watercolor นุ่มนวล",
  },
  {
    value: "comic-strip",
    label: "Comic Strip / Manga",
    hint: "ตัดเป็น panel ตามจังหวะเรื่อง",
    placeholder:
      "เช่น: นักดาบหญิงผมเงิน เสื้อคลุมสีเขียว เข้าโจมตีมังกรไฟตัวใหญ่ในถ้ำ panel เปิดด้วย wide shot ของถ้ำ panel กลางเป็น close-up ใบหน้านักดาบกัดฟัน panel ปิดด้วย action shot ฟันโดน สไตล์มังงะ ลายเส้นไดนามิก",
  },
  {
    value: "brand-kit",
    label: "Brand Kit",
    hint: "logo + variation + favicon + business card",
    placeholder:
      "เช่น: ร้านกาแฟชื่อ \"Slow Tide\" บรรยากาศชายทะเลยามเช้า อบอุ่นเรียบง่าย ลูกค้าคนทำงานครีเอทีฟอายุ 25-40 ค่านิยม: pour-over, single-origin, sustainability โทนสี: ทรายอบอุ่น + น้ำเงินเข้ม + ขาวครีม",
  },
  {
    value: "album-cover",
    label: "Album Cover Pack",
    hint: "ปกอัลบั้ม + singles + canvas + banner",
    placeholder:
      "เช่น: EP ชื่อ \"Late August\" 4 เพลง: 1) Distance, 2) Borrowed Time, 3) Coast, 4) Late August อารมณ์ shoegaze + dream pop ไกด์ภาพ: ฟิล์ม 35mm ฤดูร้อนตอนปลาย แสงสีส้มอุ่น เงาเบลอ palette เน้นชมพูซีด-ฟ้าอ่อน",
  },
  {
    value: "coloring-book",
    label: "Coloring Book",
    hint: "หนังสือระบายสีพร้อมพิมพ์",
    placeholder:
      "เช่น: หนังสือระบายสี theme \"สัตว์ทะเลผจญภัย\" สำหรับเด็ก 4-7 ขวบ 10 หน้า แต่ละหน้ามี 1 ตัวเด่น (ปลาฉลามใจดี, ปลาหมึกยักษ์ติดหนวด, ปลาดาวเต้นรำ ฯลฯ) ลายเส้นใหญ่ ๆ ระบายง่าย",
  },
  {
    value: "slide-deck",
    label: "Slide Deck Illustrator",
    hint: "ภาพประกอบ presentation ครบเซ็ต",
    placeholder:
      "เช่น: pitch deck สำหรับ startup ด้านสุขภาพจิต ผ่านแอป mindfulness 8 สไลด์: ปก, ปัญหา, solution, market size, product demo, traction, team, ask สไตล์ flat geometric vector palette เขียวมิ้นต์ + ครีม + เทาเข้ม",
  },
  {
    value: "wedding",
    label: "Wedding Stationery",
    hint: "การ์ดแต่งงาน suite ทั้งเซ็ต",
    placeholder:
      "เช่น: งานแต่งของ Aom & Best วันที่ 14 กุมภาพันธ์ 2027 ที่ The Sukosol กรุงเทพฯ ธีม: garden in twilight, ดอกไม้ป่าและ greenery, palette สีลาเวนเดอร์อ่อน + เซจ + ครีม typography: script handwritten + serif modern",
  },
  {
    value: "world-atlas",
    label: "Fictional World Atlas",
    hint: "แผนที่โลก + region + flag สำหรับนิยาย",
    placeholder:
      "เช่น: โลก \"Aerthos\" ทวีปลอยฟ้า 4 ทวีป: Velric (อาณาจักรเหล็ก), Sylhar (ป่าเทพ), Drakemoor (ภูเขาไฟ), Cor'thal (มหาสมุทรน้ำแข็ง) สไตล์แผนที่: parchment hand-drawn ลายมือ ink compass rose มี sea monster doodles",
  },
  {
    value: "dnd-session",
    label: "D&D Session Prep",
    hint: "battlemap + NPC + items สำหรับ session",
    placeholder:
      "เช่น: session ที่ปาร์ตี้ไปหมู่บ้านชายแดน Greyfen NPCs: Mara พ่อค้า (หญิงวัยกลางคน ผมเทา), Father Aldric บาทหลวง (ชายแก่ผมขาว), Bramble คนสวนปริศนา (เด็กหนุ่มผมแดง) เผชิญโจร 6 คนที่จะเล่นซุ่มในป่า มี item: amulet ทองแดงรูปนกฮูก โทน gothic countryside",
  },
  {
    value: "ad-campaign",
    label: "Ad Campaign",
    hint: "ครีเอทีฟหลายขนาดจาก concept เดียว",
    placeholder:
      "เช่น: แคมเปญเปิดตัวกาแฟสำเร็จรูปยี่ห้อ \"Wakeful\" ตลาดคนทำงานวัย 25-35 ในเมือง message: รสจริงเหมือนกาแฟร้าน แต่พกได้ทุกที่ key visual: คนถือซองกาแฟกลางการประชุมที่ไม่จบสิ้น tagline: \"Caffeine that keeps up\" palette: ดำ + เหลืองขมิ้น + ขาว",
  },
  {
    value: "avatar-styles",
    label: "Avatar Style Studio",
    hint: "ตัวเองเดียวในหลายสไตล์",
    placeholder:
      "เช่น: ผู้ชายไทยอายุ 28 ผมสีดำตัดสั้นแบบ undercut ใส่แว่นกรอบเหลี่ยม เสื้อยืดสีเขียวกองทัพ มี mole เล็ก ๆ ใต้ตาขวา แววตาสบาย ๆ ยิ้มมุมปาก",
  },
  {
    value: "tattoo",
    label: "Tattoo Concept Lab",
    hint: "concept เดียว หลายสไตล์ + body mockup",
    placeholder:
      "เช่น: tattoo รูปนกฮูกบนกิ่งไม้ ในจันทร์เต็มดวง subject อยู่บนต้นแขนด้านนอก ขนาดประมาณ 12 ซม. ต้องการดู fineline / traditional / blackwork / dotwork + mockup บนแขนจริงด้วย",
  },
  {
    value: "visual-novel",
    label: "Visual Novel Pack",
    hint: "ตัวละคร × expressions + backgrounds + UI",
    placeholder:
      "เช่น: VN เกี่ยวกับชมรมดนตรีโรงเรียนมัธยมญี่ปุ่น ตัวละครหลัก: Mei (โปรแทกอนิสต์ ผู้หญิงผมยาวสีเงิน เครียด ๆ), Aiko (เพื่อนสนิท ผมสั้นน้ำตาล ร่าเริง), Sensei Tanaka (ครูดนตรีหนวด) สถานที่: ห้องดนตรี / โรงอาหาร / ดาดฟ้าตอนเย็น tone: warm slice-of-life with melancholy undertones",
  },
  {
    value: "boss-phases",
    label: "Boss Phase Reveals",
    hint: "บอสตัวเดียวเปลี่ยน 3-5 form",
    placeholder:
      "เช่น: บอสไฟนัล Astheron the Hollow King — กษัตริย์โบราณที่ผูกพันธสัญญากับความว่างเปล่า phase 1: เหมือนคนแก่นั่งบนบัลลังก์หินผุพัง สวมเสื้อคลุมขาด phase 2: ลุกขึ้นยืน ผิวหลุดออก เปิดให้เห็นความว่างเปล่าข้างใน phase 3: ไม่มีร่าง เหลือแค่บัลลังก์ลอยและตา 7 ดวง — silhouette anchor: เงาคนนั่งโครงเดิม, signature: ตาว่าง ๆ สีดำสนิท",
  },
  {
    value: "webtoon",
    label: "Webtoon Vertical",
    hint: "comic แนวตั้งสำหรับอ่านบนมือถือ",
    placeholder:
      "เช่น: ฉาก confession บนดาดฟ้าตอนพระอาทิตย์ตก ตัวเอก: Jisoo (ผู้หญิงผมยาวสีน้ำตาลเข้ม สวมยูนิฟอร์มมัธยม) Min-jun (ผู้ชายผมดำตัดกลาง) เริ่มจาก wide shot ดาดฟ้า → close-up มือสั่นของ Jisoo → bubble \"ผม...\" → impact panel ใบหน้า Min-jun ตกใจ → wide shot ห่าง สไตล์: modern Korean webtoon palette warm pastel",
  },
  {
    value: "music-video",
    label: "Music Video Storyboard",
    hint: "frame-by-frame ตามจังหวะเพลง",
    placeholder:
      "เช่น: เพลง indie folk ชื่อ \"Coast Drive\" 3:20 นาที เนื้อหาเกี่ยวกับการขับรถเลียบทะเลในวัยรุ่น มี verse-chorus-verse-chorus-bridge-chorus-outro mood: nostalgic, sun-bleached, slight melancholy ใช้ฟิล์ม 35mm ฤดูร้อน นักร้องชายผมเทาอ่อน เสื้อยืดขาว ขับ Volkswagen Beetle เก่าสีเหลือง",
  },
  {
    value: "restaurant-identity",
    label: "Restaurant Identity",
    hint: "logo + signage + menu + uniform + interior",
    placeholder:
      "เช่น: ร้าน \"Khao Sang\" ข้าวแกงไทยพื้นบ้านในย่าน Ari กรุงเทพฯ ลูกค้า: คนทำงานวัย 25-40 อยากกินของดีในราคาจริง วิบ: warm casual ไม่หรู เน้นวัตถุดิบและความใส่ใจของคนทำ palette: น้ำตาลแดง terracotta + ครีมมิ่ง + เขียวใบโหระพา typography: handwritten Thai serif + clean Latin sans",
  },
  {
    value: "crowdfunding",
    label: "Crowdfunding Campaign",
    hint: "hero + tier rewards + stretch goals",
    placeholder:
      "เช่น: Kickstarter เปิดตัวกระเป๋าเดินทาง smart ชื่อ \"Wandr\" ผลิตในไทย กระเป๋ามี GPS tag, charging port, water-resistant tier rewards: $79 (Early Bird, 1 bag), $99 (Standard 1 bag), $189 (Couple Pack 2 bags), $499 (Founder's Edition 2 bags + lifetime warranty + signed thank-you) stretch goals: $50K (extra color: forest green), $100K (custom monogram service)",
  },
  {
    value: "multi-platform-cover",
    label: "Multi-Platform Cover",
    hint: "ปกเกมตามทุก storefront",
    placeholder:
      "เช่น: เกม indie ชื่อ \"Hollow Cinder\" 2D Metroidvania key visual: นักผจญภัยหญิงในชุดเกราะ ถือดาบเรืองแสงสีฟ้า อยู่หน้าทางเข้าวิหารใต้ดิน palette: ดำเข้ม + ฟ้า ember + ทองเรืองแสง mood: gothic atmospheric loneliness",
  },
  {
    value: "audiobook",
    label: "Audiobook Cover Pack",
    hint: "ปก + chapter divider art ทุกบท",
    placeholder:
      "เช่น: หนังสือ \"The Quiet Garden\" โดย Sarah Lim — นวนิยาย slice-of-life เกี่ยวกับสวนชุมชนในย่านเมืองเก่า บท: 1) Spring Arrival, 2) The First Seed, 3) Mira's Journal, 4) Summer Storm, 5) Harvest Light, 6) Rooting Down ภาพ: watercolor botanical, palette สี sage + cream + warm sun yellow",
  },
  {
    value: "newsletter-pack",
    label: "Newsletter Header Pack",
    hint: "12 email headers ใช้ identity เดียวกัน",
    placeholder:
      "เช่น: newsletter ชื่อ \"Foglight\" รายสัปดาห์ ผู้เขียนเป็น designer ที่เขียนเกี่ยวกับ creative practice + slow internet 12 ตอนแรกหัวข้อ: 1) On Beginnings, 2) Tools that Wait, 3) Reading Aloud, ... motif: ตะเกียงฟ็อคไลท์ที่เปลี่ยนสี/วัตถุประกอบในแต่ละ issue palette: น้ำเงินเข้ม + ส้มอบอุ่น + ครีม",
  },
  {
    value: "saas-landing",
    label: "SaaS Landing Hero Pack",
    hint: "hero + feature illos + UI mockups",
    placeholder:
      "เช่น: SaaS ชื่อ \"Threadly\" ช่วย agency จัดการ client comms ใน inbox เดียว ฟีเจอร์หลัก: unified inbox, AI summary, threaded replies, time-tracking ลูกค้า: freelance agency 5-30 คน value prop: \"Stop drowning in client email\" สไตล์: flat geometric vector with thin accents palette: navy + coral + cream",
  },
  {
    value: "event-kit",
    label: "Conference / Event Kit",
    hint: "banner + booth + name tag + slides",
    placeholder:
      "เช่น: meetup \"Bangkok DesignOps 2026\" 14 มีนาคม 2026 ที่ TCDC speakers 6 คนจาก agency ในกรุงเทพ + โตเกียว theme: \"Systems for Humans\" mood: warm professional ไม่ corporate-cold palette: deep teal + warm beige + accent coral",
  },
  {
    value: "anatomy",
    label: "Anatomy Plate Set",
    hint: "labeled medical illustrations เป็นชุด",
    placeholder:
      "เช่น: ชุดภาพประกอบเรื่อง \"ระบบการหายใจของมนุษย์\" สำหรับนักเรียนชั้นมัธยมปลาย (ไม่ใช่ระดับ med school) ต้องการ: full thorax overview, lungs cut-away, alveoli close-up, diaphragm motion diagram, gas exchange flow chart label เป็นภาษาอังกฤษพร้อมคำแปลใต้ภาพ",
  },
  {
    value: "poetry",
    label: "Poetry Book",
    hint: "ภาพประกอบบทกวี เน้น mood",
    placeholder:
      "เช่น: รวมบทกวี \"After Rain\" 6 บท: 1) The Window, 2) Lost Letters, 3) August Light, 4) Train at Dusk, 5) Silver Tea, 6) After Rain ทั้งเล่ม mood: nostalgic, quiet, melancholy + small hope ภาพ: watercolor wash + faint ink lines, palette muted blue-gray + cream + occasional ochre",
  },
  {
    value: "history-timeline",
    label: "History Timeline",
    hint: "panel-by-panel ตามลำดับเวลา",
    placeholder:
      "เช่น: ไทม์ไลน์การปฏิวัติฝรั่งเศส 1789-1799 events: 1) Storming of the Bastille (Jul 1789), 2) Declaration of the Rights of Man, 3) Women's March on Versailles, 4) Flight to Varennes, 5) Reign of Terror, 6) Execution of Louis XVI, 7) Thermidorian Reaction, 8) Rise of Napoleon สำหรับนักเรียนมัธยม สไตล์: muted earth-tone illustration + ink details",
  },
  {
    value: "lab-procedure",
    label: "Lab Procedure Steps",
    hint: "step-by-step diagrams สำหรับการทดลอง",
    placeholder:
      "เช่น: การทดลองวัดอัตราการสังเคราะห์แสงของพืชน้ำ Elodea 7 ขั้น: 1) เตรียมเครื่องแก้วและสารเคมี, 2) ตัดต้น Elodea และวางในหลอดทดลอง, 3) เติม sodium bicarbonate solution, 4) ตั้งแหล่งกำเนิดแสงห่าง 30 ซม., 5) นับฟองออกซิเจน 5 นาที, 6) เปลี่ยนระยะแสง, 7) บันทึกและเปรียบเทียบ",
  },
  {
    value: "outfit-lookbook",
    label: "30-Day Outfit Lookbook",
    hint: "เสื้อผ้าในตู้ → 12-20 outfit combinations",
    placeholder:
      "เช่น: capsule wardrobe ฤดูร้อน เสื้อผ้า: t-shirt ขาว, t-shirt ดำ, เสื้อเชิ้ตลายทางฟ้า, เสื้อเชิ้ตลินินเบจ, กางเกงยีนส์ตรง, กางเกงขาสั้นกากี, กระโปรงผ้าฝ้ายเขียวสาง, รองเท้าผ้าใบขาว, รองเท้าหนังน้ำตาลเตี้ย, กระเป๋าหนังเล็กดำ คน: ผู้ชายไทยอายุ 27 รูปร่างปกติ ผมตัดสั้น style: clean smart-casual neutral palette",
  },
  {
    value: "travel-itinerary",
    label: "Travel Mood Boards",
    hint: "mood board ต่อวันของทริป",
    placeholder:
      "เช่น: ทริปเกียวโต 4 วัน Day 1: arrival + Gion evening walk, Day 2: Fushimi Inari sunrise + matcha cafe + Nishiki market, Day 3: Arashiyama bamboo + boat ride + Tenryu-ji, Day 4: tea ceremony + Kiyomizu-dera at dusk vibe: meditative, autumn, quiet treatment: 35mm Portra 400 film, slightly grainy warm",
  },
  {
    value: "sports-team",
    label: "Sports Team Identity",
    hint: "logo + jersey + mascot + helmet ครบเซ็ต",
    placeholder:
      "เช่น: ทีมฟุตบอลใหม่ \"Bangkok Tide\" ในจังหวัดเดียว palette: navy blue + tide-foam white + accent gold motif: คลื่นและสายฟ้า typography: collegiate serif สำหรับ wordmark + bold sans condensed สำหรับ jersey numbers",
  },
  {
    value: "greeting-cards",
    label: "Greeting Card Library",
    hint: "การ์ดทุกโอกาสในสไตล์เดียวกัน",
    placeholder:
      "เช่น: line การ์ดอวยพร 8 ใบ — Birthday, Anniversary, Thank You, Sympathy, Congratulations, Get Well Soon, Holiday, Just Because สไตล์: hand-painted gouache, palette เขียว sage + ครีม + ส้มอุ่น typography: handwritten brush-pen Latin + serif Thai",
  },
  {
    value: "gig-poster",
    label: "Gig Poster Set",
    hint: "show เดียวกัน หลายสไตล์ poster",
    placeholder:
      "เช่น: gig \"Slow Tide\" headline + supporting acts \"Wax Moon\" และ \"Iron Robin\" ที่ Studio Lam กรุงเทพฯ วันที่ 22 พฤษภาคม 2026 เวลา 20:00 genre: dream pop / shoegaze mood: hazy moody nostalgic",
  },
  {
    value: "evolution",
    label: "Evolution Timeline",
    hint: "subject เดียวกันเปลี่ยนตามเวลา",
    placeholder:
      "เช่น: คาเฟ่ \"Slow Tide\" ในย่าน Charoenkrung — ปี 1: just opened, simple wooden bench seating, hand-painted sign, single espresso machine — ปี 5: established, crowd of regulars, expanded into next-door space, wall of regulars' polaroids — ปี 20: institution, shop became a small chain, original founder's son running it, vintage walls preserved with new tech identity anchor: navy-blue door + foghorn icon",
  },
  {
    value: "changelog",
    label: "Visual Changelog",
    hint: "release notes แบบมีภาพประกอบ",
    placeholder:
      "เช่น: app \"Threadly\" v2.4 release: 1) NEW — Calendar sidebar (visualize meetings + emails together), 2) IMPROVED — AI summary now 3x faster, 3) NEW — Snooze threads until specific time, 4) FIXED — gmail labels syncing inconsistently, 5) DEPRECATED — old keyboard shortcuts (replaced) สไตล์: flat geometric + thin accent lines, palette navy + coral + cream",
  },
];

const ROLE_LABEL: Record<string, string> = {
  "key-art": "Key Visual",
  environment: "Environment",
  character: "Character",
  "ui-mock": "UI Mock",
  prop: "Prop",
  item: "Item",
  map: "Map",
  encounter: "Encounter",
  npc: "NPC",
  cover: "Cover",
  page: "Page",
  "back-cover": "Back Cover",
  panel: "Panel",
  "logo-primary": "Logo (Primary)",
  "logo-secondary": "Logo (Secondary)",
  "logo-mono": "Logo (Mono)",
  favicon: "Favicon",
  avatar: "Avatar",
  "business-card": "Business Card",
  pattern: "Pattern",
  merch: "Merch",
  "main-cover": "Main Cover",
  single: "Single",
  canvas: "Canvas",
  banner: "Banner",
  "page-cover": "Cover Page",
  "slide-cover": "Cover Slide",
  slide: "Slide",
  "slide-divider": "Divider",
  "slide-closing": "Closing",
  "save-the-date": "Save-the-Date",
  invitation: "Invitation",
  rsvp: "RSVP",
  menu: "Menu",
  "table-number": "Table Number",
  "thank-you": "Thank You",
  "welcome-sign": "Welcome Sign",
  program: "Program",
  "world-map": "World Map",
  "region-map": "Region Map",
  "city-map": "City Map",
  flag: "Flag",
  heraldry: "Heraldry",
  battlemap: "Battlemap",
  "location-shot": "Location",
  "npc-portrait": "NPC",
  handout: "Handout",
  "ig-square": "IG Square 1:1",
  story: "Story 9:16",
  "youtube-horizontal": "YouTube 16:9",
  "fb-link": "FB 1.91:1",
  "portrait-feed": "Portrait 4:5",
  leaderboard: "Leaderboard 3:1",
  "mobile-banner": "Mobile Banner",
  design: "Design",
  "body-mockup": "Body Mockup",
  "character-sprite": "Character Sprite",
  background: "Background",
  "ui-dialogue": "UI — Dialogue Box",
  "ui-title": "UI — Title Screen",
  "phase-1": "Phase 1",
  "phase-2": "Phase 2",
  "phase-3": "Phase 3",
  "phase-4": "Phase 4",
  "phase-final": "Final Phase",
  "panel-tall": "Panel — Tall",
  "panel-wide": "Panel — Wide",
  "panel-square": "Panel — Square",
  "panel-impact": "Panel — Impact",
  intro: "Intro",
  verse: "Verse",
  chorus: "Chorus",
  bridge: "Bridge",
  outro: "Outro",
  transition: "Transition",
  signage: "Signage",
  "menu-cover": "Menu Cover",
  "specials-card": "Specials Card",
  uniform: "Uniform",
  interior: "Interior",
  flyer: "Flyer",
  hero: "Hero",
  explainer: "Explainer",
  "reward-tier": "Reward Tier",
  "stretch-goal": "Stretch Goal",
  "update-banner": "Update Banner",
  "steam-capsule": "Steam Capsule",
  "steam-hero": "Steam Hero",
  "steam-logo": "Steam Logo",
  "switch-banner": "Switch Banner",
  "mobile-icon": "Mobile Icon",
  "epic-art": "Epic Art",
  "ps-tile": "PS Tile",
  "web-banner": "Web Banner",
  "chapter-divider": "Chapter Divider",
  "newsletter-header": "Newsletter Header",
  feature: "Feature",
  "ui-mockup": "UI Mockup",
  testimonial: "Testimonial",
  cta: "CTA",
  backdrop: "Backdrop",
  "slide-template": "Slide Template",
  "name-tag": "Name Tag",
  "social-header": "Social Header",
  schedule: "Schedule",
  "sponsor-wall": "Sponsor Wall",
  overview: "Overview",
  "cross-section": "Cross-Section",
  "close-up": "Close-up",
  diagram: "Diagram",
  comparison: "Comparison",
  "section-divider": "Section Divider",
  "event-panel": "Event Panel",
  step: "Step",
  outfit: "Outfit",
  mascot: "Mascot",
  "jersey-home": "Jersey (Home)",
  "jersey-away": "Jersey (Away)",
  helmet: "Helmet",
  sticker: "Sticker",
  "card-birthday": "Birthday Card",
  "card-anniversary": "Anniversary Card",
  "card-thank-you": "Thank-You Card",
  "card-sympathy": "Sympathy Card",
  "card-congratulations": "Congratulations Card",
  "card-get-well": "Get-Well Card",
  "card-holiday": "Holiday Card",
  "card-just-because": "Just-Because Card",
  poster: "Poster",
  checkpoint: "Checkpoint",
  improvement: "Improvement",
  "bug-fix": "Bug Fix",
  deprecation: "Deprecation",
};

export default function GameConceptGenerator() {
  const [mode, setMode] = useState<GameConceptMode>("pitch-deck");
  const [spec, setSpec] = useState("");

  const [planStatus, setPlanStatus] = useState<PlanStatus>("idle");
  const [planError, setPlanError] = useState<string | null>(null);
  const [planLog, setPlanLog] = useState<string | null>(null);

  const [conceptId, setConceptId] = useState<string | null>(null);
  const [title, setTitle] = useState<string | null>(null);
  const [brief, setBrief] = useState<string | null>(null);
  const [assets, setAssets] = useState<Asset[]>([]);

  const [isGenerating, setIsGenerating] = useState(false);

  async function handlePlan(e: React.FormEvent) {
    e.preventDefault();
    if (!spec.trim() || planStatus === "planning") return;

    setPlanStatus("planning");
    setPlanError(null);
    setPlanLog(null);
    setAssets([]);
    setConceptId(null);
    setTitle(null);
    setBrief(null);

    try {
      const res = await fetch("/api/game-concept/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, spec }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPlanStatus("error");
        setPlanError(data?.error ?? "Plan generation failed");
        setPlanLog(data?.log ?? null);
        return;
      }
      const plan = data as PlanResponse;
      setConceptId(plan.conceptId);
      setTitle(plan.title);
      setBrief(plan.brief);
      setAssets(
        plan.assets.map((a) => ({
          index: a.index,
          role: a.role,
          title: a.title,
          description: a.description,
          imagePrompt: a.imagePrompt,
          runStatus: "pending" as const,
        })),
      );
      setPlanStatus("ready");
    } catch (err) {
      setPlanStatus("error");
      setPlanError(err instanceof Error ? err.message : "Unknown error");
    }
  }

  function updateAsset(index: number, patch: Partial<Asset>) {
    setAssets((prev) =>
      prev.map((a) => (a.index === index ? { ...a, ...patch } : a)),
    );
  }

  async function handleGenerateAll() {
    if (!conceptId || assets.length === 0 || isGenerating) return;

    setIsGenerating(true);
    setAssets((prev) =>
      prev.map((a) => ({
        ...a,
        runStatus: "loading",
        errorMessage: undefined,
        errorLog: undefined,
        imageUrl: undefined,
      })),
    );

    const snapshots = assets.map((a) => ({
      index: a.index,
      imagePrompt: a.imagePrompt,
    }));

    await Promise.allSettled(
      snapshots.map(async ({ index, imagePrompt }) => {
        try {
          const res = await fetch("/api/game-concept/asset", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              conceptId,
              assetIndex: index,
              imagePrompt,
            }),
          });
          const data = await res.json();
          if (!res.ok) {
            updateAsset(index, {
              runStatus: "error",
              errorMessage: data?.error ?? "Generation failed",
              errorLog: data?.log,
            });
            return;
          }
          updateAsset(index, { runStatus: "done", imageUrl: data.imageUrl });
        } catch (err) {
          updateAsset(index, {
            runStatus: "error",
            errorMessage: err instanceof Error ? err.message : "Unknown error",
          });
        }
      }),
    );

    setIsGenerating(false);
  }

  const planning = planStatus === "planning";
  const hasPlan = planStatus === "ready" && assets.length > 0;
  const currentMode = MODES.find((m) => m.value === mode);

  return (
    <div className="flex flex-col gap-8">
      <header className="space-y-2">
        <h2 className="text-2xl font-semibold tracking-tight">
          สร้าง Game Concept Pack
        </h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          ใส่ pitch ของเกมหรือ spec ดันเจี้ยน → Codex วางแผน asset list ทั้งชุด
          → คุณตรวจ/แก้แต่ละ asset → กดสร้างรูปทั้งหมดพร้อมกัน
        </p>
      </header>

      <form onSubmit={handlePlan} className="flex flex-col gap-4">
        <div>
          <label className="mb-2 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            ประเภท package
          </label>
          <div className="flex flex-wrap gap-2">
            {MODES.map((m) => {
              const active = mode === m.value;
              return (
                <button
                  key={m.value}
                  type="button"
                  disabled={planning}
                  onClick={() => setMode(m.value)}
                  className={`flex flex-col items-start rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                    active
                      ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                      : "border-zinc-300 bg-white hover:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900"
                  } disabled:cursor-not-allowed disabled:opacity-50`}
                >
                  <span className="font-medium">{m.label}</span>
                  <span
                    className={`text-xs ${
                      active ? "opacity-80" : "text-zinc-500"
                    }`}
                  >
                    {m.hint}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Spec / Pitch
          </label>
          <textarea
            value={spec}
            onChange={(e) => setSpec(e.target.value)}
            rows={6}
            maxLength={4000}
            disabled={planning}
            placeholder={currentMode?.placeholder}
            className="w-full resize-y rounded-lg border border-zinc-300 bg-white p-3 text-sm shadow-sm outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900"
          />
          <div className="mt-1 flex items-center justify-between">
            <span className="text-xs text-zinc-500">{spec.length} / 4000</span>
            <button
              type="submit"
              disabled={planning || !spec.trim()}
              className="rounded-lg bg-zinc-900 px-5 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
            >
              {planning ? "กำลังวางแผน..." : "วางแผน Asset List"}
            </button>
          </div>
        </div>
      </form>

      {planning && (
        <div className="flex items-center justify-center gap-3 rounded-xl border border-dashed border-zinc-300 bg-zinc-50 p-8 text-sm text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900/40">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-700 dark:border-zinc-700 dark:border-t-zinc-200" />
          <p>Codex กำลังวางแผน asset ทั้งแพ็ค...</p>
        </div>
      )}

      {planStatus === "error" && (
        <div className="space-y-2 rounded-xl border border-red-300 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/40">
          <p className="text-sm font-medium text-red-700 dark:text-red-300">
            วางแผนไม่สำเร็จ: {planError}
          </p>
          {planLog && (
            <details className="text-xs">
              <summary className="cursor-pointer text-zinc-500">
                ดู log จาก codex
              </summary>
              <pre className="mt-2 max-h-72 overflow-auto rounded-md bg-zinc-100 p-3 text-xs dark:bg-zinc-900">
                {planLog}
              </pre>
            </details>
          )}
        </div>
      )}

      {hasPlan && (
        <section className="flex flex-col gap-5">
          <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900/40">
            {title && (
              <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
            )}
            {brief && (
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                {brief}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              ตรวจสอบ image prompt ของแต่ละชิ้นได้ จากนั้นกด
              &ldquo;สร้างรูปทั้งหมด&rdquo;
            </p>
            <button
              type="button"
              onClick={handleGenerateAll}
              disabled={isGenerating}
              className="rounded-lg bg-zinc-900 px-5 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
            >
              {isGenerating
                ? "กำลังสร้าง..."
                : assets.some((a) => a.runStatus === "done")
                  ? "สร้างรูปทั้งหมดอีกครั้ง"
                  : "สร้างรูปทั้งหมด"}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {assets.map((asset) => (
              <AssetCard
                key={asset.index}
                asset={asset}
                disabled={isGenerating}
                onChange={(patch) => updateAsset(asset.index, patch)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function AssetCard({
  asset,
  disabled,
  onChange,
}: {
  asset: Asset;
  disabled: boolean;
  onChange: (patch: Partial<Asset>) => void;
}) {
  const roleLabel = ROLE_LABEL[asset.role] ?? asset.role;
  return (
    <article className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/40">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
            {roleLabel}
          </span>
          <span className="text-xs text-zinc-500">#{asset.index}</span>
        </div>
        <StatusBadge status={asset.runStatus} />
      </header>

      <input
        type="text"
        value={asset.title}
        onChange={(e) => onChange({ title: e.target.value })}
        disabled={disabled}
        className="rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-sm font-semibold outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950"
      />

      <label className="flex flex-col gap-1 text-xs text-zinc-500">
        คำอธิบาย
        <textarea
          value={asset.description}
          onChange={(e) => onChange({ description: e.target.value })}
          rows={2}
          disabled={disabled}
          className="w-full resize-y rounded-md border border-zinc-300 bg-white p-2 text-sm text-zinc-900 outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        />
      </label>

      <label className="flex flex-col gap-1 text-xs text-zinc-500">
        Image prompt (ใช้สร้างรูป)
        <textarea
          value={asset.imagePrompt}
          onChange={(e) => onChange({ imagePrompt: e.target.value })}
          rows={3}
          disabled={disabled}
          className="w-full resize-y rounded-md border border-zinc-300 bg-white p-2 text-xs font-mono text-zinc-900 outline-none focus:border-zinc-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        />
      </label>

      <div className="flex min-h-[200px] items-center justify-center overflow-hidden rounded-lg border border-dashed border-zinc-300 bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900/40">
        {asset.runStatus === "pending" && (
          <p className="px-3 text-center text-xs text-zinc-500">
            ยังไม่ได้สร้างรูป
          </p>
        )}
        {asset.runStatus === "loading" && (
          <div className="flex flex-col items-center gap-2 text-xs text-zinc-500">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-700 dark:border-zinc-700 dark:border-t-zinc-200" />
            <p>กำลังสร้าง...</p>
          </div>
        )}
        {asset.runStatus === "done" && asset.imageUrl && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={asset.imageUrl}
            alt={asset.title}
            className="h-full w-full object-cover"
          />
        )}
        {asset.runStatus === "error" && (
          <div className="w-full space-y-2 p-3">
            <p className="text-xs font-medium text-red-600 dark:text-red-400">
              {asset.errorMessage}
            </p>
            {asset.errorLog && (
              <details className="text-[11px]">
                <summary className="cursor-pointer text-zinc-500">log</summary>
                <pre className="mt-1 max-h-40 overflow-auto rounded bg-zinc-100 p-2 dark:bg-zinc-900">
                  {asset.errorLog}
                </pre>
              </details>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

function StatusBadge({ status }: { status: AssetRunStatus }) {
  const map: Record<AssetRunStatus, { label: string; className: string }> = {
    pending: {
      label: "รอ",
      className:
        "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400",
    },
    loading: {
      label: "สร้าง",
      className:
        "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
    },
    done: {
      label: "เสร็จ",
      className:
        "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
    },
    error: {
      label: "ผิด",
      className: "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300",
    },
  };
  const { label, className } = map[status];
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${className}`}
    >
      {label}
    </span>
  );
}
