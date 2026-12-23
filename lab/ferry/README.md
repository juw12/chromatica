# Chromatica · The Last Ferry / Feri Terakhir

An offline companion chapter in English and Bahasa Indonesia. Who will you take across the lake? It is a separate preview, not a replacement for your current game. It never overwrites your main save or changes your Aura.

**Play:** Open the one-file edition in a modern browser. Pick Cinder, Kestrel or Briar, remember one decision from their road, then sail to any two lights. The third light is optional. On shore you can leave a different ending, save a postcard, or walk the pier again. The dots of light on your hull count the objects you found. Your browser remembers visited endings when local storage is available.

**Controls:** tap or click, or use the arrow keys and Enter. Numbers choose answers or numbered lights. Escape returns. The top buttons change language and sound. The chapter honours the device’s reduced-motion setting. No account, external downloads or tracking.

**Bermain:** Pilih Cinder, Kestrel, atau Briar. Ingat satu keputusan, lalu datangi dua cahaya mana saja di danau. Cahaya ketiga menyimpan rahasia. Di darat, pilih akhir ceritamu dan simpan kartu pos. Gunakan sentuhan, tombol angka, atau tombol panah dan Enter. Tekan Escape untuk kembali. Tombol di atas mengatur bahasa dan suara. Progres disimpan di peramban jika tersedia.

## Build from the source pack

Run `python lab/ferry/build.py The-Last-Ferry.html` from the extracted root. The generator reads the original game's three road moments, shared colour engine and local fonts; it needs only Python 3.10 or later. `python lab/ferry/test_ferry.py` uses Playwright plus its Chromium browser. All artwork and chimes are drawn or synthesised on the device.

The test game is independent. To host it from the full game, provide an otherwise empty `#ferry` element, load the chapter styles and scripts after `CH.Colours`, and pass a journey and return handler to `CH.Ferry.open`. With a valid previous answer the memory scene uses it instead of asking again. The host owns focus, pause, audio ducking and controller handling. Full release requires verifying the Mac source, version history, offline shell and real host controls first.

## First-time playtest, without prompts

Give a new player the game without explaining the third light or how the choices are recalled. Observe whether they leave the pier, choose a light and arrive ashore without help. Ask *“What, if anything, changed because of something you did earlier?”* and *“Whose story did you want to follow next?”* Write down their own words, not a guess at a personality type. Distinguish choosing a second crossing from starting the whole game again. Do not count a browser test as a player vote.

For the full game, keep the original validation goals separate: 7 of 10 rate their Aura 4/5 or better, people use two Lenses without repeated instruction and 4 of 10 start another journey.
