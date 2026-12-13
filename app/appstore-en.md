# Computer Store Tycoon – the English App Store page (en-US, primary language)

Read by `node app/tools/asc-app.mjs` (the code blocks under each bold heading). The Swedish page is
`app/appstore.md`. Apple ID 6846566603, bundle `io.eightbitcat.computerstoretycoon`, SKU computerstoretycoon.
Category Games → Simulation + Strategy. Free with in-app purchases. Available everywhere except mainland China.
Brand names in the app are parodies (js/shops/dator/parodi.js) – never write real brand names (Intel, NVIDIA,
Nintendo, PlayStation …) on the store page.

**Name** (max 30)
```
Computer Store Tycoon
```

**Subtitle** (max 30)
```
Build PCs from 1983 to today
```

**Promotional Text** (max 170)
```
Open a tiny computer shop in a basement in 1983. Build PCs part by part, fix broken consoles, beat the rival stores – and grow it into a megastore chain by 2026.
```

**Description** (max 4,000)
```
It is 1983. You have a damp basement, a workbench and a few thousand in the bank. Customers walk in and ask for a computer. Build it, test it, sell it – and keep going until your little shop is the biggest computer store chain in town in 2026.

BUILD EVERY COMPUTER BY HAND
Choose from more than 12,000 parts across four decades: processors, motherboards, memory, graphics cards, floppy and hard drives, sound cards, power supplies, cases and fans. Seat the CPU, add memory, plug in every cable, tighten the screws, carry the PC to the desk and press the power button. Forgot the power cable? Nothing happens – find out why.

TROUBLESHOOT LIKE A PRO
Beeps, black screens, smoke and overheating. Read the symptoms, open the case and find the fault. Customers bring in broken machines for repair, and a good diagnosis earns stars and tips.

REPAIR CONSOLES
A blinking 8-bit console, a 16-bit console with no sound, a disc console that won't read discs, a handheld with dead pixel rows, a console with a red warning light. Open it up, measure, order the spare part, swap it and test it on the TV in your own console corner.

THE YEARS GO BY
Every year new parts, consoles, games and operating systems are released, and old ones disappear from the wholesaler. See what comes out next year, stock up on the hot new graphics card and keep your shelves up to date from the 8-bit era to today.

FROM BASEMENT HOLE TO MEGASTORE
Move from the basement to street level, a neighborhood shop, a corner store, the Computer House and a Megastore – then open more stores and build a chain. Every step gives more room for shelves, booths, a console corner and an arcade room.

SELL READY-MADE PCs
Later on you don't have to assemble every computer yourself: buy ready-made PCs from the wholesaler and sell them over the counter. It's quick and easy – but you earn a lot less than on the machines you build yourself.

BEAT THE RIVALS
Other computer stores in town fight you for customers with price wars, new branches and big campaigns. Grow your market share and overtake them one by one.

A CAREER THROUGH FOUR DECADES
Clear goals for every decade, a workshop diploma with skill levels for building, troubleshooting and console repair, staff to hire and train, your own PC models reviewed by the computer magazines, an annual award gala, daily rewards and three daily missions. Your staff keep working while you are away.

PLAY WITH A FRIEND
Invite a friend with your code and run the same store together: take orders, build computers side by side and see each other's cursor in real time. Your friends list shows who is playing right now.

Hand-drawn pixel art, no ads and no account needed. Optional purchases: starting capital, the Pro Workshop, all starting years and Supporter.
```

**Keywords** (max 100, commas without spaces – words already in the name and subtitle are indexed anyway)
```
pc,builder,simulator,repair,console,retro,hardware,gpu,shop,manager,business,pixel,80s,90s,idle,tech
```

**Support URL**
```
https://8bitcat.github.io/pixelverkstan/support.html
```

**Marketing URL**
```
https://8bitcat.github.io/pixelverkstan/
```

**Copyright**
```
2026 8bitcat Productions
```

**Notes** (App Review, English, max 4,000 – the six points from APPSTORE-AUTOMATION.md)
```
1. SCREEN RECORDING
Attached: a physical iPhone on the latest iOS, starting with launching the app (first customer, building and testing a PC, Extra with the purchases, Friends).

2. PURPOSE AND AUDIENCE
A pixel-art business simulation (single player, optional co-op) for all ages who like tycoon and PC-building games. You run a computer store from 1983 to 2026: build PCs part by part, troubleshoot faults, repair consoles, buy stock from a wholesaler and grow from a basement to a megastore while rival stores compete with you. It is the app version of our web game Pixelverkstan.

3. HOW TO USE IT
No login, account or setup. In this build the interface text is in Swedish; button names are quoted as they appear.
- Start screen: "Spela" (Play) opens the store in 1983 and a short guide walks you through the first customers. Tap a customer, accept, build the PC by dragging parts and cables, then test it at the desk.
- In-app purchases: the "Extra" tile on the start screen, or the diamond button in the in-game top bar. Startkapital/Stort startkapital (consumables) add in-game money to the open store; the amount is shown before buying. Proffsverkstaden (Pro Workshop) unlocks the workshop tools and faster deliveries, Alla startår (All Starting Years) unlocks the starting years 1991/1999/2008/2021, Supporter adds a gold sign and gold avatar clothes. "Återställ köp" (Restore Purchases) is in Extra and in "Inställningar" (Settings). Nothing is random and everything can be reached without paying.
- Friends: "Kompisar" (Friends) shows a six-character friend code; "Bjud in" (Invite) shares a link https://pixelverkstan.8bitcat.io/k/CODE that opens the app. Typing another device's code adds a friend. "Starta ett rum" (Open a room) opens the store for co-op with a four-letter room code; another device joins with that code. In a room the players can send short text messages (max 80 characters) shown as speech bubbles; rooms are private (code needed to join) and messages are not stored.
- Notifications are optional: the game asks in its own dialog after the first successful build (or when a friend is added), and only a "yes" shows the iOS prompt. Local reminders (daily reward, 3 and 7 days). Push is only used for "your friend is playing now", never for ads.
- The rating prompt uses SKStoreReviewController after a happy moment (new year, new premises), never for a new player and at most once every 120 days.

4. EXTERNAL SERVICES
- Apple StoreKit for the in-app purchases.
- pixelverkstan.8bitcat.io (our own Cloudflare Worker): friends list, co-op relay and push tokens for APNs. It stores the friend code, the in-game name the player picks (max 16 characters), store progress (year, premises, store name, reputation, money level), when the player was last seen, the friends list and the push token if notifications are allowed. Co-op messages are relayed, not stored. No e-mail, location or real names.
- stats.8bitcat.io (our own server): anonymous usage statistics (random app-generated ID, days used, version, language and named game steps such as "first build finished"). Not linked to the user, no tracking, no advertising ID.
- GitHub Pages / GitHub Releases (8bitcat.github.io/pixelverkstan): the privacy policy, support page and content updates of the bundled HTML/JS/CSS game (same features and purpose, guideline 3.3.1(B)); the app never executes code outside its web view.
No ads, no third-party analytics, no AI services at runtime.

5. REGIONAL DIFFERENCES
None. The app works the same in all countries. It is not offered in mainland China.

6. REGULATED INDUSTRY / THIRD-PARTY CONTENT
Not a regulated industry. All graphics are original pixel art drawn by us, and the music and sound effects are our own. Real computer and console brands are replaced by parody names in the app (e.g. "Intol"); no real logos or trademarks are shown. In-game prices and products are fictional.

Contact: hello@8bitcat.io
```
