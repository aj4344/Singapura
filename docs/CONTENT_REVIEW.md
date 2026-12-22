# Content review

Every claim about Singapore and every Singlish line in the game, for a Singaporean reviewer to
check. **Nothing here has been reviewed by a Singaporean yet: every row is `needs Singaporean
review`.** The text was written from general knowledge, not from cited sources.

**How to review:** change a row's status to `ok`, or to `change: <what it should say>`. Then edit the
JSON file named in the row. When a line in the game changes, copy the new text here: a unit test
(`tests/unit/content-review.test.ts`) fails if a card, or a line with a Singlish particle, is missing
from this page.

## Please look at these first

These are the ones most likely to be wrong or to land badly.

| # | What to check | Where | Status |
|---|---|---|---|
| 1 | "Nearly four in five residents live in" an HDB flat. Is that still a fair round figure? | card `hdb_living`, Priya | needs Singaporean review |
| 2 | "Since 2021, clearing your own table at a hawker centre has been required, not only polite." | card `tray_return`, Uncle Kim Huat, Uncle Raju | needs Singaporean review |
| 3 | UNESCO listed "hawker culture" in December 2020. The card says "intangible cultural heritage"; residents say "heritage list" more loosely. | card `hawker_culture`, Jia Hui, Mdm Noraini | needs Singaporean review |
| 4 | Wakes and weddings at the void deck: is the tone respectful enough, above all Mdm Chua's "Same chairs, I think"? | card `void_deck`, Uncle Tan, Mdm Chua | needs Singaporean review |
| 5 | "Uncle" and "Auntie": does the advice about age feel right, and the joke about the young teacher? | card `uncle_auntie`, Aisyah, Wei Jie | needs Singaporean review |
| 6 | Liza is a live-in domestic worker with rest days, a choir and a diploma. Is she shown with dignity, and is Little India a likely place for her to meet friends? | `liza` | needs Singaporean review |
| 7 | "Power sia", said by an older kopi seller: right word, right speaker? | Uncle Seng | needs Singaporean review |
| 8 | "Sayang", said by an older stallholder to a stranger: warm or odd? | Mdm Noraini | needs Singaporean review |
| 9 | Chope with tissue: the game treats it as widely accepted. Some people dislike it. Is that balance fair? | card `chope`, Auntie Molly, Arif, Nadia | needs Singaporean review |
| 10 | The airport welcome: a host hands every new arrival a free transport card. A friendly invention, or misleading for real visitors? | Devi | needs Singaporean review |
| 11 | Each resident's job, name and hobbies together: does anyone read as a stereotype? | `content/residents/` | needs Singaporean review |

## Culture cards

File: `content/culture/cards.json`.

| Card | Text | Try it | Status |
|---|---|---|---|
| `chope` Chope | To "chope" is to reserve a seat. At a hawker centre, people leave a small thing on the table, most famously a packet of tissues, before they go to order. Others see it and look for another seat. It is a habit built on trust, not a rule. | Leave a tissue packet on your seat before you queue. Never leave your wallet or phone. | needs Singaporean review |
| `ordering_kopi` Ordering kopi | Kopi is strong local coffee with condensed milk and sugar. Kopi-O has sugar but no milk, and kopi-C uses evaporated milk instead. Add "siew dai" for less sweet, "kosong" for no sugar, and "peng" for iced. | Build your order in pieces: kopi-O kosong peng is iced black coffee with no sugar. | needs Singaporean review |
| `tray_return` Returning your tray | After eating, you carry your tray and dishes to a tray return station. Since 2021, clearing your own table at a hawker centre has been required, not only polite. It keeps birds away and gives the next person a clean seat. | Look for the tray return racks before you sit, so you know where to go afterwards. | needs Singaporean review |
| `hawker_culture` Hawker culture | Hawker centres grew from street food sellers who were moved into shared, covered spaces with clean water. People of every background eat there side by side. In December 2020, UNESCO added Singapore's hawker culture to its list of intangible cultural heritage. | Try one dish from a different stall each visit, and share so everyone can taste more. | needs Singaporean review |
| `hdb_living` HDB living | HDB flats are public housing built by the Housing and Development Board, which was set up in 1960. Nearly four in five residents live in one. Each estate has shops, food, playgrounds and greenery close by, so daily life happens downstairs. | Look up: laundry poles, plants and painted block numbers all tell you about a block. | needs Singaporean review |
| `void_deck` The void deck | The open ground floor of an HDB block is called the void deck. It is left empty so that neighbours can use it: weddings, wakes, chess games, and a dry place to sit when it rains. You may see very different events in the same space in one week. | If there is a wake or a wedding, walk around the tent and keep your voice low. | needs Singaporean review |
| `uncle_auntie` "Uncle" and "Auntie" | Younger people often call older adults "Uncle" or "Auntie", even when they are not related. It is a friendly sign of respect for hawkers, drivers and neighbours. For someone close to your own age, a simple "hello" or "excuse me" is safer. | Try "Thank you, Uncle" or "Thank you, Auntie" when you collect your food. | needs Singaporean review |
| `queue_culture` Queue culture | People in Singapore queue for almost everything, and a long line is often read as a sign of good food. Join at the back, keep the line neat, and have your order ready. If you are unsure where the line ends, just ask. | Ask "Is this the queue?" before joining. Nobody minds the question. | needs Singaporean review |

## Facts and customs in dialogue

Files: `content/dialogue/<resident>.json`. The node is the key inside `nodes`.

| Resident | Node | Line | Status |
|---|---|---|---|
| `aisyah` | teach | Here we call older people "Uncle" or "Auntie", even if we're not related. It's respectful, but warm. | needs Singaporean review |
| `aisyah` | teach | The danger zone is people who aren't that old. Guess wrong and you get the Look. | needs Singaporean review |
| `aisyah` | teach | My rule: if they could be my parents' age, Uncle or Auntie. If not, just smile and say "hello". | needs Singaporean review |
| `aisyah` | again | If you like murals, take the train to Bugis and walk to Kampong Glam. My school's near there. | needs Singaporean review |
| `arif` | flav | Red bean, sweetcorn, palm sugar, and one experiment every Friday. | needs Singaporean review |
| `arif` | teach | Get a seat first, because ice doesn't wait. Put a tissue packet down to chope it, then come and order. | needs Singaporean review |
| `arif` | teach | And if you see someone else's packet, find another seat. That's the deal, everyone plays along. | needs Singaporean review |
| `arif` | teach | I once saw a man chope with one slipper. He hopped to my stall. Respect. | needs Singaporean review |
| `auntie_lan` | intro | Yes dear, rice or porridge? Two veg one meat? | needs Singaporean review |
| `auntie_lan` | teach | Here we queue for everything. Food, bubble tea, even for a free umbrella. | needs Singaporean review |
| `auntie_lan` | teach | If the line is long, people think: must be good! So the line gets longer. | needs Singaporean review |
| `auntie_lan` | teach | You join at the back, keep it neat, and know your order. When you reach me, just point, point, point. | needs Singaporean review |
| `auntie_lan` | chatter | Two veg one meat, next! | needs Singaporean review |
| `auntie_molly` | teach | That is how we chope. You put a tissue packet on the seat, then you go and queue for food. | needs Singaporean review |
| `auntie_molly` | teach | When people see it, they know somebody is coming back. So they find another table. | needs Singaporean review |
| `auntie_molly` | respect | Mostly, yes. Nobody will fine you, but people will look at you. | needs Singaporean review |
| `auntie_molly` | respect | If you're not sure, ask "Is this seat taken?" Nobody minds. | needs Singaporean review |
| `auntie_molly` | notissue | Umbrella also can. Name card also can. But not your phone, please. | needs Singaporean review |
| `devi` | intro | This transport card is for you. Tap it at the gate when you go in, and again when you come out. | needs Singaporean review |
| `devi` | intro | Take the green line to Teck Lim. It's only one stop, and you'll be in time for breakfast. | needs Singaporean review |
| `devi` | teach | Picture one big open hall with many small kitchens. Each stall has its own cook and its own dish. | needs Singaporean review |
| `devi` | teach | Years ago the cooks sold food on the street. They were moved under one roof, with clean water. | needs Singaporean review |
| `devi` | teach | In 2020 UNESCO put our hawker culture on its heritage list. We celebrated by eating, of course. | needs Singaporean review |
| `faizal` | where | Look out for tissue packets on the seats. Someone there will explain them better than I can. | needs Singaporean review |
| `faizal` | queue | We queue for the train as well. Please stand to the sides of the doors and let passengers alight first. | needs Singaporean review |
| `faizal` | queue | It's the same at the food stalls. Join at the back and keep the line moving. | needs Singaporean review |
| `faizal` | fav | Dhoby Ghaut. Two lines, one transfer, very clear signs. | needs Singaporean review |
| `jia_hui` | teach | My grandmother sold noodles from a pushcart by the road. Then hawkers were moved into centres like this one. | needs Singaporean review |
| `jia_hui` | teach | Clean water, a roof, and everyone eating together. Any language, any background, same table. | needs Singaporean review |
| `jia_hui` | teach | In 2020, UNESCO put our hawker culture on its heritage list. Grandma said, "Heritage? I was just cooking." | needs Singaporean review |
| `jia_hui` | after | Not many young people want this job. The hours are long and the wok is hot. | needs Singaporean review |
| `jia_hui` | again | If you like old shops, take the train to Chinatown. My supplier is there. | needs Singaporean review |
| `liza` | teach | I like how everything is downstairs. Market food, the playground, the shop, all in five minutes. | needs Singaporean review |
| `liza` | teach | The flats look the same from outside, but every corridor has its own plants and its own smells. | needs Singaporean review |
| `liza` | teach | When the grandmother was unwell, the neighbours in the next flat cooked for us for a week. | needs Singaporean review |
| `liza` | after | I'm studying too, at night. Caregiving diploma. Two modules left. | needs Singaporean review |
| `liza` | rest | I meet my friends in Little India. We eat, we talk, and we have a choir. I sing alto. | needs Singaporean review |
| `liza` | again | It's my rest day. I'm not carrying anything, look! | needs Singaporean review |
| `marcus` | teach | My order's kopi-C kosong. Evaporated milk, no sugar. It took me years to get there. | needs Singaporean review |
| `marcus` | teach | Start with plain kopi, then try siew dai, which is less sweet. Work your way down. | needs Singaporean review |
| `marcus` | teach | If you say it confidently, Uncle Seng nods. I live for that nod. | needs Singaporean review |
| `marcus` | bye | If you take the train to Marina Bay, look at the waterfront. The drainage is excellent. | needs Singaporean review |
| `mdm_chua` | teach | I know everybody, because everybody passes the void deck. That open space under the block. | needs Singaporean review |
| `mdm_chua` | teach | Last month on Saturday there was a wedding there. On Tuesday, a wake. Same chairs, I think. | needs Singaporean review |
| `mdm_chua` | teach | Nobody finds it strange. It belongs to all of us, so it has to do everything. | needs Singaporean review |
| `mdm_chua` | again | On weekdays I'm in Chinatown, at my cousin's shop. Come and visit. The purple line stops there. | needs Singaporean review |
| `mdm_noraini` | intro | The rice is cooked in coconut milk with pandan leaf. That's what you're smelling. | needs Singaporean review |
| `mdm_noraini` | teach | My mother sold it from a basket, house to house. Then she got a stall, and now it's mine. | needs Singaporean review |
| `mdm_noraini` | teach | Many of us here started like that. Different food, same story. | needs Singaporean review |
| `mdm_noraini` | teach | They say it's on a world heritage list now. I say, good, then you'd better eat it while it's hot. | needs Singaporean review |
| `mdm_noraini` | again | I start at four in the morning, you know. By now I'm half asleep. | needs Singaporean review |
| `nadia` | artist | I paint murals in Kampong Glam. Big walls, tall ladder, very sunburnt neck. | needs Singaporean review |
| `nadia` | teach | You can sit anywhere without a tissue packet on it. The packet means it's choped, so it's taken. | needs Singaporean review |
| `nadia` | teach | I love that. One tiny paper square, and a hundred strangers agree on what it says. | needs Singaporean review |
| `nadia` | teach | I painted one on a wall once, two metres tall. People took photos. Nobody leaned on it. | needs Singaporean review |
| `nadia` | again | Come and see the lanes in Kampong Glam at night. Take the green line to Bugis. | needs Singaporean review |
| `priya` | teach | These are HDB flats. Public housing, started in 1960. Nearly four in five people here live in one. | needs Singaporean review |
| `priya` | teach | It's not just the flat. Food, shops, playground, clinic: everything is planned to be a short walk away. | needs Singaporean review |
| `priya` | teach | I grew up in Block B. Now I live two floors above my parents. They call it "independent". | needs Singaporean review |
| `priya` | after | Every door is different inside. Orchids, fish tanks, one man with nine clocks. | needs Singaporean review |
| `priya` | neigh | Some do, some just nod in the lift. But when someone is sick, soup appears at the door. | needs Singaporean review |
| `priya` | again | Wait for the rain under the block. Everyone does. It's half our social life. | needs Singaporean review |
| `uncle_kim_huat` | teach | When you finish eating, bring your tray to that green rack. Bowls, chopsticks, tissue, all together. | needs Singaporean review |
| `uncle_kim_huat` | teach | Since 2021 it's a rule at hawker centres. Before that, a lot of people just walked away. | needs Singaporean review |
| `uncle_kim_huat` | teach | Now the birds don't come so much, and the next person gets a clean seat. | needs Singaporean review |
| `uncle_raju` | teach | When you're done, take your tray to the green rack yourself. Don't leave it for Kim Huat. | needs Singaporean review |
| `uncle_raju` | teach | He'll never complain, he's too nice. So I complain for him. | needs Singaporean review |
| `uncle_raju` | teach | It's the rule now, and it's also just good manners. | needs Singaporean review |
| `uncle_seng` | teach | Kopi is with condensed milk and sugar. Kopi-O: no milk. Kopi-C: evaporated milk. | needs Singaporean review |
| `uncle_seng` | teach | Want less sweet? Say "siew dai". No sugar at all, "kosong". With ice, "peng". | needs Singaporean review |
| `uncle_seng` | teach | Then you just join the words. Easy, right? | needs Singaporean review |
| `uncle_seng` | quiz | Now I test you. Iced, black, no sugar. How do you say? | needs Singaporean review |
| `uncle_seng` | close | That one is evaporated milk, less sweet. Also nice, but not black. | needs Singaporean review |
| `uncle_seng` | close | It's kopi-O kosong peng. Say it three times, it will stick. | needs Singaporean review |
| `uncle_seng` | again | Rain like this, everybody wants it hot. | needs Singaporean review |
| `uncle_tan` | teach | This is the void deck. The bottom of the block, left empty on purpose. | needs Singaporean review |
| `uncle_tan` | teach | Weddings here, funerals here. Children play, old men lose at chess. All in the same place. | needs Singaporean review |
| `uncle_tan` | teach | If you see a wake, just walk around and keep quiet. If you see a wedding, smile. | needs Singaporean review |
| `uncle_tan` | again | See? Rain comes, whole block comes down to sit. The void deck fills up by itself. | needs Singaporean review |
| `wei_jie` | teach | If you want good stories, talk to the uncles and aunties. And call them that, it helps. | needs Singaporean review |
| `wei_jie` | teach | It's not only for family. Say "Uncle, can I ask you something?" and you'll be there for an hour. | needs Singaporean review |
| `wei_jie` | teach | I came for ten seconds of kopi sounds. Uncle Seng gave me his life story. Best file I have. | needs Singaporean review |

## Singlish and local speech

Used lightly, and only by speakers off formal duty. MRT and airport staff (Faizal, Devi) speak standard English. *Ah*,
*lah* and *sia* are the only particles used; also check the grammar ("Rain also they queue") and the
words *aiyo*, *wah*, *eh*, *sayang* and *chope*.

| Resident | Node | Line | Status |
|---|---|---|---|
| `arif` | teach | Get a seat first, because ice doesn't wait. Put a tissue packet down to chope it, then come and order. | needs Singaporean review |
| `arif` | teach | I once saw a man chope with one slipper. He hopped to my stall. Respect. | needs Singaporean review |
| `arif` | again | Tell me about choping seats. | needs Singaporean review |
| `auntie_lan` | intro | Yes dear, rice or porridge? Two veg one meat? | needs Singaporean review |
| `auntie_lan` | intro | Wait ah, the line is that way. | needs Singaporean review |
| `auntie_lan` | ask | Wah, you asked! Very good. That's the best question in Singapore. | needs Singaporean review |
| `auntie_lan` | teach | If the line is long, people think: must be good! So the line gets longer. | needs Singaporean review |
| `auntie_lan` | again | Rain also they queue. See? Umbrellas in a straight line. | needs Singaporean review |
| `auntie_lan` | again | Night time I'm just cleaning up. Come early tomorrow lah. | needs Singaporean review |
| `auntie_lan` | chatter | Two veg one meat, next! | needs Singaporean review |
| `auntie_lan` | chatter | Long queue means good food lah. | needs Singaporean review |
| `auntie_lan` | chatter | Sambal is finished. Come earlier. | needs Singaporean review |
| `auntie_molly` | intro | Eh, careful! You nearly sat on my tissue packet. | needs Singaporean review |
| `auntie_molly` | intro | Aiyo, that face. You're new here, right? I'm Molly. | needs Singaporean review |
| `auntie_molly` | new_here | No need to say sorry lah. Everybody is new one time. | needs Singaporean review |
| `auntie_molly` | new_here | But you must learn about the tissue. Very important. | needs Singaporean review |
| `auntie_molly` | teach | That is how we chope. You put a tissue packet on the seat, then you go and queue for food. | needs Singaporean review |
| `auntie_molly` | notissue | Umbrella also can. Name card also can. But not your phone, please. | needs Singaporean review |
| `auntie_molly` | again | Ah, it's you again. Still remember what the tissue is for? | needs Singaporean review |
| `auntie_molly` | chatter | Got tissue? I got three packets. | needs Singaporean review |
| `auntie_molly` | chatter | This table I chope since 11:30. | needs Singaporean review |
| `auntie_molly` | chatter | You eat already or not? | needs Singaporean review |
| `marcus` | intro | Morning. Sorry, I'm not very good before kopi. Marcus. | needs Singaporean review |
| `marcus` | intro | What kopi do you order? | needs Singaporean review |
| `marcus` | teach | My order's kopi-C kosong. Evaporated milk, no sugar. It took me years to get there. | needs Singaporean review |
| `marcus` | teach | Start with plain kopi, then try siew dai, which is less sweet. Work your way down. | needs Singaporean review |
| `marcus` | again | What was your kopi order? | needs Singaporean review |
| `mdm_chua` | look | Looking is free. Talking is also free. | needs Singaporean review |
| `mdm_chua` | bye | Bring an umbrella. This sky, you cannot trust one. | needs Singaporean review |
| `mdm_chua` | again | On weekdays I'm in Chinatown, at my cousin's shop. Come and visit. The purple line stops there. | needs Singaporean review |
| `mdm_chua` | chatter | Chinatown was packed today, aiyo. | needs Singaporean review |
| `mdm_chua` | chatter | This sky cannot be trusted. | needs Singaporean review |
| `mdm_noraini` | intro | Good day, sayang. Nasi lemak? It's still warm. | needs Singaporean review |
| `mdm_noraini` | again | Ah, you came back. That's how I know the sambal is right. | needs Singaporean review |
| `nadia` | teach | You can sit anywhere without a tissue packet on it. The packet means it's choped, so it's taken. | needs Singaporean review |
| `uncle_kim_huat` | thanks | A ship or a table, same thing. Do it properly. | needs Singaporean review |
| `uncle_kim_huat` | ships | People only notice when something is not working. Here also the same. | needs Singaporean review |
| `uncle_kim_huat` | again | Hello again. Eaten already? | needs Singaporean review |
| `uncle_kim_huat` | chatter | Table six, clean already. | needs Singaporean review |
| `uncle_kim_huat` | chatter | Mind the floor, still wet. | needs Singaporean review |
| `uncle_kim_huat` | chatter | Tan, you take one hour to move one horse. | needs Singaporean review |
| `uncle_raju` | bye | Come hungry next time. One prata is never one prata. | needs Singaporean review |
| `uncle_raju` | again | Rain, hot curry, hot prata. What more do you need? | needs Singaporean review |
| `uncle_raju` | final | The other fellow still buys prata from me. I give him the small ones. | needs Singaporean review |
| `uncle_raju` | chatter | One prata is never one prata. | needs Singaporean review |
| `uncle_seng` | intro | Yes, next! What kopi you want? | needs Singaporean review |
| `uncle_seng` | intro | ...First time ordering, ah? No problem. I teach you. | needs Singaporean review |
| `uncle_seng` | later | Okay, no rush. The kopi is not going anywhere. | needs Singaporean review |
| `uncle_seng` | teach | Then you just join the words. Easy, right? | needs Singaporean review |
| `uncle_seng` | quiz | Now I test you. Iced, black, no sugar. How do you say? | needs Singaporean review |
| `uncle_seng` | right | Wah! Power sia. You order like you grew up here. | needs Singaporean review |
| `uncle_seng` | right | Come back tomorrow, I give you a harder one. | needs Singaporean review |
| `uncle_seng` | close | That one is evaporated milk, less sweet. Also nice, but not black. | needs Singaporean review |
| `uncle_seng` | funny | Ha! Coffee also can. I will understand you. | needs Singaporean review |
| `uncle_seng` | funny | But learn the words. When you order properly, the whole queue smiles. | needs Singaporean review |
| `uncle_seng` | again | Ah, my student! What is it today? | needs Singaporean review |
| `uncle_seng` | again | Rain like this, everybody wants it hot. | needs Singaporean review |
| `uncle_seng` | again | Dinner crowd coming soon. Quick quick. | needs Singaporean review |
| `uncle_seng` | years | Thirty-one years. Same stall, same kettle handle. The kettle I changed twice. | needs Singaporean review |
| `uncle_seng` | years | My customers' children now bring their children. That one, no money can buy. | needs Singaporean review |
| `uncle_seng` | chatter | Water hot already. Mind your hand. | needs Singaporean review |
| `uncle_seng` | chatter | Thirty-one years, still same spot. | needs Singaporean review |
| `uncle_seng` | chatter | Tomorrow I try to bake. Pray for me. | needs Singaporean review |
| `uncle_tan` | winning | Winning, losing, not important. If I win too fast, nobody to talk to. | needs Singaporean review |
| `uncle_tan` | after | People say "void" means empty. I say it means got space for everybody. | needs Singaporean review |
| `uncle_tan` | bus | Drove a bus. Every road I know. Ask me the way to anywhere. | needs Singaporean review |
| `uncle_tan` | bus | Now I take the MRT for free feeling. Somebody else drives, I look out. | needs Singaporean review |
| `uncle_tan` | again | See? Rain comes, whole block comes down to sit. The void deck fills up by itself. | needs Singaporean review |
| `uncle_tan` | chatter | Got wind today. Good for sitting. | needs Singaporean review |

## Names and roles

Files: `content/residents/<resident>.json`. All are invented people. Background is never an input to behaviour.

| Resident | Name | Role | Status |
|---|---|---|---|
| `aisyah` | Aisyah | Secondary school student | needs Singaporean review |
| `arif` | Arif | Dessert hawker | needs Singaporean review |
| `auntie_lan` | Auntie Lan | Mixed rice hawker | needs Singaporean review |
| `auntie_molly` | Auntie Molly | Retired bookkeeper | needs Singaporean review |
| `devi` | Devi | Arrivals host | needs Singaporean review |
| `faizal` | Faizal | Station staff | needs Singaporean review |
| `jia_hui` | Jia Hui | Third-generation hawker | needs Singaporean review |
| `liza` | Liza | Helps a family in Block B | needs Singaporean review |
| `marcus` | Marcus | Works in Marina Bay | needs Singaporean review |
| `mdm_chua` | Mdm Chua | Shopkeeper | needs Singaporean review |
| `mdm_noraini` | Mdm Noraini | Nasi lemak hawker | needs Singaporean review |
| `nadia` | Nadia | Mural artist | needs Singaporean review |
| `priya` | Priya | Home-care nurse | needs Singaporean review |
| `uncle_kim_huat` | Uncle Kim Huat | Hawker centre cleaner | needs Singaporean review |
| `uncle_raju` | Uncle Raju | Prata hawker | needs Singaporean review |
| `uncle_seng` | Uncle Seng | Kopi stall hawker | needs Singaporean review |
| `uncle_tan` | Uncle Tan | Void deck chess regular | needs Singaporean review |
| `wei_jie` | Wei Jie | Polytechnic student | needs Singaporean review |

## MRT network (stylised)

File: `content/transit/mrt.json`. A tiny version of the real network: most stations are left out, and
Teck Lim is invented.

| Line | Stations, in order | Status |
|---|---|---|
| East-West Line (ew) | Changi Airport → Teck Lim → Bugis → City Hall | needs Singaporean review |
| North-South Line (ns) | Orchard → Dhoby Ghaut → City Hall → Marina Bay | needs Singaporean review |
| North-East Line (ne) | Chinatown → Dhoby Ghaut → Little India | needs Singaporean review |

- Faizal says Dhoby Ghaut has "two lines, one transfer". True in the game's network; the real station
  has three lines.
- The real Changi Airport branch needs a change at Tanah Merah; the game runs one train straight through.
- The trip times (3 minutes a stop) are far shorter than real ones; the map says it is not to scale.
- Nadia sends you to Bugis on the green line, Mdm Chua says the purple line stops at Chinatown.

## Places and what inspired them

| In the game | Inspired by | Status |
|---|---|---|
| Teck Lim (invented town) | HDB towns in general, no single estate | needs Singaporean review |
| Three painted blocks with void decks and stone chess tables | Common HDB block and void deck designs | needs Singaporean review |
| Hawker centre: six stalls, fixed tables with red stools, green tray return rack | Neighbourhood hawker centres in general | needs Singaporean review |
| Stall types: kopi, mixed rice, noodles, nasi lemak, prata, shaved-ice dessert | Common stall types; the stall names are invented | needs Singaporean review |
| Patterned tiles at the station and the hawker centre aisle | Peranakan tile patterns; may be unusual in a real HDB town | needs Singaporean review |
| Covered walkway, provision shop with a cat, playground, bus stop | Everyday HDB surroundings | needs Singaporean review |

| Airport arrival hall: baggage belt, arrivals board, big windows, indoor garden with a small waterfall | Changi's indoor greenery in general; no real terminal is copied | needs Singaporean review |
| MRT gates with card readers, green ticket machines | MRT stations in general | needs Singaporean review |
| Train ride on a viaduct past HDB blocks | Above-ground stretches of the MRT | needs Singaporean review |

The other five districts have no maps or residents yet. Their landmarks will be added here in M4.
