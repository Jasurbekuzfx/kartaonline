# KARTA CLUB — to'liq dizayn prompti

ChatGPT bilan kelishilgan (2026-12-30). Ilovaning 10 ta ekrani skrinshotlari ko'rib chiqilgan.
Quyidagi **"MASTER PROMPT"** bo'limini to'liq nusxalab, AI dizayn vositasiga bering
(Figma AI, Google Stitch, v0 va h.k.). Prompt inglizcha, ekrandagi yozuvlar o'zbek lotinida.

---

## 1. Hozirgi ekranlardagi zaif joylar (ChatGPT xulosasi)

| № | Ekran | O'zgartirish kerak |
|---|---|---|
| 1 | Bosh sahifa | Bo'sh joylar ko'p, o'yin kartochkalari sodda, banner kichik. Kuchli vizual hero va o'yin illustratsiyalari kerak. |
| 2 | Kunlik mukofot | Mukofot katakchalari kichik, 7-kun ajralib turishi kerak. Sandiq va tangalar 3D ko'rinishda bo'lsin. |
| 3 | G'ildirak | Juda oddiy. Segmentlar, markaziy detal va aylanish effektlari yaxshilansin. |
| 4 | Do'kon | Mahsulot rasmlari bir xil uslubda emas, pastkilari kesilgan. Preview, animatsiya va xarid holatlari kerak. |
| 5 | O'yin tanlash | Modal sodda. Har o'yin uchun katta illustratsiya, o'yinchilar soni, tavsif, qoidalar. |
| 6 | Lobby | Juda bo'sh. Xonalar, avatarlar, stavka va holatlar ko'proq vizual bo'lsin. |
| 7 | Durak stoli | Karta joylashuvi va o'yinchilar ko'rinishi yaxshilansin. Karta harakatlari, taymer, kozir, navbat aniq bo'lsin. |
| 8 | Stikerlar | Oddiy emoji. O'zbekona personajli professional animatsiyali stikerlar kerak. |
| 9 | Reyting | Katta bo'sh joy. Kuchli TOP-3 podium, to'liq ro'yxat, liga nishonlari, statistika. |
| 10 | Do'stlar | Juda sodda. Taklif oynalari, avatarlar, yozishmalar va ovozli chat kerak. |

Hali yo'q ekranlar: to'liq profil, match natijasi, sozlamalar, shaxsiy yozishma, ovozli chat.

---

## 2. MASTER PROMPT (shu bo'limni to'liq nusxalang)

```text
KARTA CLUB — COMPLETE PREMIUM MOBILE GAME UI/UX REDESIGN MASTER PROMPT

PROJECT OVERVIEW
Redesign the entire KARTA CLUB mobile application from scratch as a premium, highly polished, social multiplayer card gaming platform for the Uzbekistan market.
The application includes five traditional card games:
- Burkozel — 32-card strategic game.
- Durak — Podkidnoy card game.
- Bura — three-card competitive game.
- Kozel — 2v2 team card game.
- 108 — a shedding card game inspired by 101.
The product must feel like a professionally designed, production-ready mobile gaming application, not a generic dashboard or casino template.
Target audience: Uzbekistan. Interface language: Uzbek Latin exclusively. Design canvas: 412 × 900 px per mobile screen. Platform: Android and iOS.
Design direction: Premium Dark Gaming, Emerald Green, Luxury Gold, Modern Social Gaming, polished 3D card illustrations, expressive Uzbek-inspired characters and fluid micro-interactions.
Create a complete, consistent design system and all application screens. Maintain the same visual identity across every screen.

IMPORTANT:
- All visible UI text must be in Uzbek Latin. Do not use Russian or English text in the actual application UI. English is permitted only for internal design annotations.
- Do not redesign the product as an online casino. No real-money gambling, betting, cash-out, deposits or financial rewards. All coins are fictional, non-redeemable virtual game currency.
- Prioritize excellent usability, readability and visual hierarchy.

A. GLOBAL VISUAL DESIGN SYSTEM

A1. Visual identity
Create an elegant premium dark interface with a distinctive emerald-green identity, combining: high-end mobile game aesthetics, modern social gaming interfaces, traditional Uzbek cultural details, premium card-table materials, subtle gold decorative elements, beautiful expressive character illustrations.
Avoid excessive gradients, excessive neon, cluttered screens and generic casino imagery.

A2. Exact color palette
Primary background #080D13 · Secondary background #0D151D · Card surface #17232D · Elevated surface #20313D
Primary emerald #00C987 · Dark emerald #087A55 · Emerald highlight #39E6AB
Luxury gold #F5C45E · Gold highlight #FFE19A · Victory gold #FFD36B
Primary text #F5F7FA · Secondary text #98A6B3 · Muted text #657583 · Borders #293743
Success #20D995 · Error #FF5268 · Information #4C9BFF · Purple #9B7AFF
Use emerald for primary actions and active states. Use gold for rewards, premium objects, achievements and important highlights. Use red only for errors and defeat states.

A3. Typography
Google Fonts — Primary: Manrope. Headings: Outfit. Numbers and compact statistics: Inter.
Main page heading 26 px bold · Section heading 20 px bold · Card heading 16 px semibold · Body 14 px · Secondary 12 px · Button labels 14–15 px bold · Currency numbers 20–24 px bold.
Ensure Uzbek characters display correctly: O‘, G‘, Sh, Ch.

A4. Layout system
Each screen exactly 412 × 900 px. 16 px horizontal padding. 8 px spacing system. 16–20 px card radius. 12 px button radius. 22 px modal radius. 1 px subtle borders. 48–54 px primary buttons. Minimum 44 × 44 px touch targets. 72 px bottom navigation plus device safe area.
All screens responsive. No cropped content, overlapping buttons, clipped cards or unreadable labels. Realistic mobile safe areas and scrolling.

A5. Shadows and surfaces
Cards: soft shadow 0 8px 28px rgba(0,0,0,0.22), subtle border rgba(255,255,255,0.07).
Premium buttons: emerald gradient #00C987 → #087A55, soft emerald glow, subtle inner highlight.
Gold buttons: gradient #FFE19A → #F5C45E, dark text, soft gold shadow.
Modals: dark elevated surface, subtle glass effect, dimmed overlay, elegant entrance animation.

A6. Iconography
Consistent Lucide-style icons, combined with custom 3D illustrations where appropriate. Do not mix unrelated icon styles.

A7. Navigation
Persistent five-item bottom navigation: Bosh sahifa · O‘yinlar · Reyting · Do‘stlar · Profil.
Active: emerald icon, emerald label, small glowing indicator. Inactive: muted gray icons and labels.

B. COMPLETE SCREEN DESIGN

B1. HOME SCREEN — BOSH SAHIFA
Top header: circular user avatar, greeting "Salom, Jasurbek!", online status indicator, virtual coin balance "5 000", add-coins icon, notification bell.
Hero banner: large premium emerald promotional card, beautiful 3D gift box illustration, heading "Kunlik sovg‘angiz tayyor!", description "Bugungi mukofotingizni olishni unutmang.", gold CTA "Mukofotni olish".
Games section "O‘yinlar": five visually rich game cards (Burkozel, Durak, Bura, Kozel, 108), each with custom card illustration, game name, player count, short Uzbek description, online player count, attractive press effect. Balanced 3-column + 2-column layout.
Quick play: "Tezkor o‘yin" — "Tasodifiy raqiblar bilan o‘yna." — emerald action icon.
Friends section: "Do‘stlaring onlayn", small overlapping avatars, "Barchasini ko‘rish".
Daily missions preview: "Bugungi vazifalar", progress bar, "3/5 bajarildi".
Bottom navigation.

B2. GAMES SCREEN — O‘YINLAR
Heading "O‘yinlar", subtitle "O‘zingizga yoqqan o‘yinni tanlang." Five large game cards:
BURKOZEL "32 kartali strategik o‘yin." · DURAK "Raqiblaringizga qarshi kurashing!" · BURA "3 karta bilan g‘alaba qozoning." · KOZEL "Juftingiz bilan birgalikda o‘ynang." · 108 "Kartalaringizni birinchi bo‘lib tugating!"
Include game illustration, player count, average game duration, rules button, "O‘ynash" CTA.
Game-details bottom sheet: game overview, basic rules, available tables, "Online o‘ynash", "Botlar bilan mashq".

B3. LOBBY — OCHIQ XONALAR
Header: back button, selected game title, coin balance. Example "Durak" / "Xonalar (12 ta)".
Stake filter chips: Barchasi · 100 · 500 · 1 000 · 5 000.
Room cards: room ID, table illustration, stake amount, occupancy "2/4", player avatar previews, waiting/ready status, "Kirish" button. Example "#BK8271" / "Stavka: 500" / "2/4 o‘yinchi".
Large gold "Xona yaratish" button, "Tasodifiy o‘yin" secondary button, "Do‘st bilan o‘ynash" button.
Room creation modal: game selection, stake selection, public/private toggle, maximum players, invite friends, "Xona yaratish".
Show empty states and loading skeletons.

B4. UNIVERSAL GAME TABLE DESIGN
One consistent gameplay system adapting to all five games. The table must be the most visually impressive screen.
Rich emerald felt, realistic gold or dark wooden borders, subtle lighting, high-quality playing cards, beautiful avatars, readable game info.
Header: back/exit, game name, room ID, stake, round number, settings.
Opponents: top, left, right; current user at bottom. Each player: avatar, nickname, number of cards, online/active status, turn highlight, voice activity indicator.
Table center: played cards, current trick, trump card when applicable, round info, turn timer.
Player hand: large overlapping cards, selected cards rise by 15 px, readable and selectable, clear rank and suit, natural shadows.
Bottom controls: Chat, Emoji, Stickers, Push-to-talk microphone, contextual game action buttons.
BURKOZEL: 32-card deck, four-player layout, clear trump indicator, trick and score info, traditional card-table atmosphere.
DURAK: 36-card deck, Podkidnoy, attacker and defender positions, visible attack cards, defending card placement, draw from deck, "Bito", "Olib olish", trump card, remaining deck count.
BURA: three cards per player, score counter, combination indicators, Bura declaration feedback, fast gameplay interface.
KOZEL: 2v2 partnership layout, teammate clearly identified, opponent team distinguished, team score, round score, card collection effects, team victory state.
108: clear discard pile, current card and suit, draw pile, card count per player, special-card indicators, active suit indicator, "Karta olish" and "Yurish" actions.
Important: game rules must be visually represented according to the actual server-side game engine. Never invent an invalid game action.

B5. DAILY REWARDS
Full-screen reward modal and dedicated page. Header "Kunlik mukofot", description "Har kuni kirib, ketma-ket mukofotlarni yig‘ing!". Large 3D treasure chest and gold coins.
Seven-day calendar: Day 1 100 · Day 2 150 · Day 3 200 · Day 4 300 · Day 5 400 · Day 6 500 · Day 7 1 000 tanga + maxsus sandiq.
Locked, collected, current-day glow, special seventh-day gold treatment. CTA "Mukofotni olish". Info "Ketma-ketlik: 3/7 kun".
Three tabs: Kunlik sovg‘a · G‘ildirak · Vazifalar.
DAILY SPIN WHEEL: premium animated gold-edged wheel. Rewards 50, 100, 150, 250, 500, 1 000 tanga, Maxsus stiker. Gold center, pointer, reward labels, spin button, remaining daily spins, winning result modal. CTA "G‘ildirakni aylantirish".
DAILY MISSIONS: "Birinchi o‘yinni yakunlang" 50 · "3 ta o‘yin o‘ynang" 100 · "1 marta g‘alaba qozoning" 150 · "Do‘st taklif qiling" 100 · "3 ta xabar yuboring" 30 · "Burkozel o‘ynang" 100 · "Durak o‘ynang" 100. Each: icon, description, progress, reward, claim button. Completion bonus "Kunlik vazifalar bonusi: 300 tanga".

B6. SHOP — DO‘KON
Header "Do‘kon", balance "5 000 tanga". Tabs: Karta orqasi · Stol matosi · Stikerlar · Tangalar.
CARD BACKS (3-column grid, each looks like a real premium card back, with name, price, owned/selected states, animated preview, "Sotib olish" / "Tanlangan"): Klassik Bepul · Zumrad 1 000 · Minimal 1 500 · Muz 2 000 · Qirollik 2 500 · Galaktika 3 500 · Samarqand 5 000 · Olmos 7 500 · Cyber 4 500 · Afsona 10 000.
TABLE CLOTHS (3D previews, animated particles and subtle surface movement on premium ones): Klassik yashil Bepul · Moviy tun 1 000 · Zumrad 2 000 · Muzlik 3 000 · Qirollik 3 500 · Samarqand 4 000 · Galaktika 5 000 · Lava 5 500 · Neon 6 000 · Afsona 10 000.
CHARACTER STICKERS: unique Uzbek-inspired sticker ecosystem; all characters original fictional cartoon characters. Collections: Choyxona otaxoni, Quvnoq yigit, Mehribon qiz, Sho‘x mushuk, Milliy qahramon, Yosh chempion. Each has 8 animated poses: Salom, Kulgi, Xafa, G‘azab, G‘alaba, O‘ylanish, Omad, Rahmat. Friendly, culturally recognizable, expressive faces, distinctive clothing, consistent proportions, transparent backgrounds, thick clean outlines, tasteful colors, smooth animation loops.
Sticker prices: Choyxona otaxoni 1 500 · Quvnoq yigit 1 200 · Mehribon qiz 1 500 · Sho‘x mushuk 1 000 · Milliy qahramon 2 500 · Yosh chempion 2 000 · Full collection 7 500.
AVATAR FRAMES (glowing, animated previews): Klassik Free · Zumrad 1 000 · Oltin 2 000 · Olmos 3 500 · Olov 4 000 · Afsona 6 000.
EMOTION EFFECTS: Gold sparkle 500 · Emerald glow 700 · Victory fireworks 1 000 · Royal crown 1 500 · Star explosion 1 200 · Legendary aura 2 500.
VIRTUAL COIN SHOP: clearly labelled as fictional in-game currency. Packages 1 000 · 5 500 · 14 000 · 37 000 · 100 000 tanga. No cash-out, real-money wagering or redeemable value.

B7. RANKING — REYTING
Header "Reyting", subtitle "Eng yaxshi o‘yinchilar". Tabs Haftalik · Umumiy · Do‘stlar. Game filters Hammasi · Burkozel · Durak · Bura · Kozel.
TOP 3 PODIUM: first place larger center avatar, gold crown, gold lighting, gold podium; second silver; third bronze. Each: avatar, nickname, league badge, points.
LEADERBOARD: scrollable, columns O‘rin · O‘yinchi · Liga · Ochko; avatar, nickname, league emblem, score; current user highlighted in emerald. Fixed bottom card "Mening o‘rnim": rank, rating, league, progress to next league.
LEAGUES (custom shield icons): Bronza 0–999 · Kumush 1 000–1 199 · Oltin 1 200–1 499 · Platina 1 500–1 799 · Olmos 1 800–2 099 · Usta 2 100–2 399 · Afsona 2 400+.

B8. FRIENDS AND PRIVATE MESSAGES
Header "Do‘stlar", subtitle "Do‘stlaringiz bilan o‘ynash yanada qiziqarli!".
Friend code card "Mening do‘st kodim" "KCL-827194", copy button "Nusxalash". Add friend input "Do‘st kodini kiriting", button "Qo‘shish".
Friend requests: avatar, nickname, accept, reject.
Friend list tabs So‘rovlar · Do‘stlar · Onlayn. Status: Onlayn · O‘yinda · Oflayn. Each card: avatar, nickname, league, status, message button, "Taklif" button.
PRIVATE MESSAGES: conversation header, friend avatar, online status, bubbles, timestamps, read receipts, text input, emoji picker, sticker picker, send button, voice message option. Examples: "Salom!", "Bugun o‘ynaymizmi?", "Durakka taklif qilaman!", "Xonaga kirdim.", "Yaxshi o‘yin bo‘ldi!".

B9. USER PROFILE
Header "Profil". Large circular avatar with animated frame. Nickname "Jasurbek", player ID "#1048271", status "Onlayn".
Level: "Daraja 7 · Tajribali", XP "1 900 / 2 700 XP", animated emerald progress bar.
League card "OLTIN LIGA": gold shield, current rating, progress toward Platina.
Statistics cards: O‘yinlar 156 · G‘alabalar 98 · G‘alaba foizi 62,8% · Ketma-ket g‘alaba 5.
Achievements grid: Birinchi qadam, G‘olib, Ketma-ket 3, Do‘stona, Burkozel ustasi, Durak ustasi, Bura ustasi, Kozel ustasi, 108 ustasi, Afsona — unique illustration, locked/unlocked, progress, reward.
Inventory: selected card back, table cloth, sticker collections, avatar frames, special effects.

B10. MATCH RESULT SCREEN
Victory: gold crown, confetti, "G‘ALABA!", "Ajoyib o‘yin!". Defeat: respectful and motivating, "Keyingi safar albatta!", no humiliating visuals.
Show final ranking, scores, coin reward, XP, rating change ("+450 tanga", "+35 XP", "+18 reyting").
Buttons: "Yana o‘ynash", "Lobbiga qaytish", "Do‘stlarni taklif qilish".

B11. SETTINGS — SOZLAMALAR
GAME: Ovoz effektlari, Fon musiqasi, Karta animatsiyalari, Vibratsiya, Animatsiya sifati.
VOICE CHAT: Mikrofon ruxsati, Kiruvchi ovoz balandligi, Mikrofon sezgirligi, Push-to-talk, Mikrofonni avtomatik o‘chirish.
NOTIFICATIONS: Do‘stlar taklifi, O‘yin taklifi, Kunlik mukofot, Mavsum yangiliklari.
PRIVACY: Kim menga xabar yubora oladi, Online holatni ko‘rsatish, Bloklangan foydalanuvchilar.
ACCOUNT: Profil ma’lumotlari, Akkaunt xavfsizligi, Chiqish.

C. COMPLETE ANIMATION SPECIFICATION
All animations fluid, premium, responsive and natural. Framer Motion or equivalent. Prefer GPU-friendly transforms and opacity. Avoid unnecessary continuous animations that drain battery.

C1. Card animations
- CARD DEAL: 420 ms, cubic-bezier(0.22, 1, 0.36, 1). Cards fly from deck to player positions, slight rotation in flight, 65 ms stagger per card, subtle shadow, smooth landing.
- CARD SHUFFLE: 900 ms, cubic-bezier(0.45, 0, 0.55, 1). Deck splits into two stacks, alternating card movement, cards merge with realistic motion, slight random rotation.
- CARD PLAY: 320 ms, cubic-bezier(0.16, 1, 0.3, 1). Selected card rises, moves to table center, rotates naturally, lands with subtle bounce.
- CARD DRAW: 350 ms, cubic-bezier(0.22, 1, 0.36, 1). Card moves from deck to hand, smooth hand rearrangement.
- TRICK COLLECTION: 600 ms, cubic-bezier(0.65, 0, 0.35, 1). Played cards gather and travel to the winning player/team; deck or score counter updates.
- TRUMP REVEAL: 650 ms, cubic-bezier(0.16, 1, 0.3, 1). Trump flips back→face, gold glow expands, trump suit icon appears.
- CARD SELECT: 160 ms, ease-out. Card moves up 15 px, slight scale increase, emerald outline.

C2. Turn timer
1000 ms per step, linear. Circular progress ring: emerald → gold near timeout → red in final seconds. Avatar ring pulses on the player's turn. Final warning pulse 300 ms.

C3. Currency and rewards
- COIN RAIN: 1 500 ms, ease-out. Gold coins fall from top, varied sizes and rotations, stop naturally, never block important controls.
- COIN COUNTER: 700 ms, cubic-bezier(0.22, 1, 0.36, 1). Smooth count-up, gold highlight at completion.
- REWARD CLAIM: 500 ms spring. Gift opens, gold particles, reward amount rises into view.
- CHEST OPENING: 1 000 ms, cubic-bezier(0.34, 1.56, 0.64, 1). Lid opens, gold light, coins and items appear, final reward card scales in.

C4. Lucky wheel
4 000–5 000 ms, cubic-bezier(0.12, 0.8, 0.2, 1). Multiple full rotations, natural deceleration, accurate landing on server-selected result, pointer click feedback, gold winning highlight. Result popup 400 ms spring.

C5. Level-up
1 300 ms spring. XP bar fills, badge expands, gold particles, text "YANGI DARAJA!", new level number and unlocked reward.

C6. Screen transitions
Page: 250 ms ease-in-out, fade + subtle horizontal movement. Modal: 280 ms cubic-bezier(0.16, 1, 0.3, 1), scale 0.94→1, fade 0→1. Bottom sheet: 320 ms cubic-bezier(0.22, 1, 0.36, 1).

C7. Button feedback
Press 100 ms, scale 0.96. Release 180 ms spring. Subtle glow. No excessive bouncing.

C8. Stickers
500–900 ms spring. Animated facial expressions, smooth body motion, small entrance effect, no excessive screen coverage. Respect reduced-motion settings.

D. ANIMATED COSMETIC ECOSYSTEM
D1. Animated card backs — 10 designs, each with distinctive pattern, subtle idle animation, card-flip preview, consistent proportions: Klassik (red and gold ornaments), Zumrad (emerald geometric), Qirollik (black and gold crown), Samarqand (Uzbek traditional ornament), Galaktika (purple cosmic particles), Olmos (crystalline reflections), Muz (blue ice crystals), Minimal (elegant geometric), Cyber (futuristic neon grid), Afsona (animated legendary ornament). Animations: rotating highlights, gentle light sweep, subtle particles; no distracting constant flashing.
D2. Animated table cloths — 10 environments with material texture, soft lighting, decorative borders, subtle animated particles, distinct color identity. Playing surface must stay readable.
D3. Uzbek character sticker collection — original, culturally inspired:
  1. CHOYXONA OTAXONI — traditional doppi, friendly elderly face, warm expression, traditional chapan, white moustache.
  2. QUVNOQ YIGIT — young Uzbek man, modern casual clothing, friendly and energetic.
  3. MEHRIBON QIZ — friendly young woman, elegant contemporary Uzbek-inspired clothing, expressive facial animation.
  4. SHO‘X MUSHUK — cute mischievous cat, large expressive eyes, playful poses.
  5. MILLIY QAHRAMON — original fantasy-inspired Uzbek hero, traditional ornamental details, confident expressions.
  6. YOSH CHEMPION — young gaming champion, crown or trophy accessories, energetic.
  Each: 8 animations — Salom (waving), Kulgi (laughing), Xafa (sad), G‘azab (funny angry), G‘alaba (celebration), O‘ylanish (thinking), Omad (fingers crossed / lucky gesture), Rahmat (thankful). Transparent backgrounds, consistent outlines. Design a preview gallery with all variants.
D4. Avatar frames — Klassik, Zumrad, Oltin, Olmos, Olov, Afsona, with subtle animated borders.
D5. Emotion effects — Gold sparkle, Emerald glow, Victory fireworks, Crown appearance, Star explosion, Legendary aura.
All cosmetic purchases use virtual coins only.

E. REAL-TIME VOICE CHAT
Visible microphone button on the game table.
E1. Push-to-talk near chat and emoji controls: press and hold to speak, release to stop, clear active state, haptic feedback. States: inactive, pressed, recording, muted, permission denied. Labels: "Gapirish uchun bosib turing", "Mikrofon yoqildi", "Mikrofon o‘chirilgan", "Mikrofonga ruxsat bering".
E2. Active speaker: emerald ring around the avatar pulsing with audio volume, small microphone icon, highlighted speaker. 180 ms response, smooth spring, audio-reactive ring, smooth fade-out after speech.
E3. Voice controls: mute microphone, mute incoming audio, individual player volume, voice settings, report player, block player.
E4. Voice settings: microphone permissions, input volume, output volume, push-to-talk sensitivity, noise suppression, echo cancellation, clear connection states. Design for portrait gameplay and compact layouts.

F. RETENTION AND ENGAGEMENT SYSTEM
Compelling but non-manipulative progression.
F1. Seasonal pass — 30 days, header "Mavsumiy yo‘l": current season, progress bar, level rewards, free track, optional cosmetic premium track (virtual currency only). Rewards: coins, card backs, avatar frames, stickers, table cloths, emotes. No gambling or random paid rewards.
F2. Tournaments — categories Kunlik turnir, Haftalik turnir, Do‘stlar turniri, Jamoaviy turnir. Show name, game type, participants, start time, entry conditions, virtual coin prize, registration status. Fictional currency only.
F3. Daily login — seven-day calendar with streak progress and missed-day explanation.
F4. Achievements — first victory, 10 games, 50 games, 100 victories, five consecutive victories, first friend, seven-day streak, master of each game. Each: unique badge, description, progress, coin or cosmetic reward.
F5. Events — Navro‘z, Mustaqillik bayrami, Yangi yil, Summer tournament, Uzbekistan Card Masters. Culturally appropriate, original decorations.

G. DESIGN QUALITY REQUIREMENTS
Must look like a real, professionally designed mobile game. Create: complete design system, all screens, consistent components, custom illustrations, empty states, loading skeletons, error and success states, modal variations, button states, game interaction states, shop item states, achievement states, responsive layouts.
Avoid: generic casino visuals, excessive gradients, tiny text, overcrowding, random icon styles, inconsistent card proportions or spacing, empty screens, cropped content, fake real-money elements.
Prioritize: gameplay clarity, visual hierarchy, smooth interaction, premium aesthetics, social experience, Uzbek cultural identity, accessibility, performance.

H. FINAL DELIVERABLES
Global design system; color and typography tokens; reusable mobile components; Home; Game selection; Lobby; five distinct game-table configurations; Daily reward; Lucky wheel; Daily missions; Shop; animated card backs; animated table cloths; six character sticker collections with eight expressions each; avatar frames; emotion effects; Ranking; Friends; Private messages; Voice chat; Profile; Achievements; Seasonal pass; Tournaments; Match results; Settings; all important modals; animation specifications and interaction prototypes.
Create the design as a coherent product, not a collection of unrelated screens. Use the existing KARTA CLUB visual identity as a starting point, but substantially improve the overall visual quality. The final product should feel like a polished, internationally competitive mobile gaming application proudly designed for Uzbek-speaking players.

FINAL CREATIVE DIRECTION: "Premium Emerald Gaming — Uzbek Social Card Club"
Deep dark backgrounds, luxurious emerald surfaces, elegant gold details, expressive original characters, beautifully animated playing cards and a highly engaging multiplayer experience.
Every visible interface label must remain in Uzbek Latin.
```

---

## 3. Personaj stikerlari

ChatGPT 3 ta namunaviy rasm chizdi: quvnoq yigit, qiz va mushuk to'plamlari.
Ular ChatGPT'dagi "Loyiha hujjati" suhbatida turibdi.

4 ta asosiy personaj:
- **Choyxona otaxoni:** doppi, chopon, oq mo'ylov.
- **Quvnoq yigit:** yashil kiyim, zamonaviy ko'rinish.
- **Mehribon qiz:** milliy naqshli kiyim, samimiy ifodalar.
- **Sho'x mushuk:** kulgili, sho'x va yoqimtoy.

Har biriga 8 ta holat: salom, kulgi, xafa, g'azab, g'alaba, o'ylanish, omad, rahmat.

**Muhim:** stikerlarni bitta umumiy rasm qilib emas, har birini alohida tayyorlang:
- rasmlarni PNG yoki WebP fayl qilib;
- animatsiyalarni Lottie yoki Rive formatida.

Shunda har bir stikerni o'yin ichida alohida yuborish mumkin bo'ladi.

## 4. Dizayn vositasidan alohida so'rang

- Har bir ekran uchun alohida 412 × 900 frame.
- Barcha komponentlar uchun yagona Design System.
- Figma'da tahrirlanadigan qatlamlar va qayta ishlatiladigan komponentlar.
- O'yin stoli uchun beshala o'yinning alohida holatlari.
- Animatsiyalar prototipi.
- Barcha ikon, avatar, karta va stikerlar alohida asset qilib eksport qilinsin.

Dizayn tayyor bo'lgach, frame'lar va assetlarni menga bering. Kodni shunga qarab o'zgartiraman.
Karta tarqatish, aralashtirish, tashlash va olish animatsiyalari ham shu yerdagi ms/easing qiymatlari bilan qilinadi.
