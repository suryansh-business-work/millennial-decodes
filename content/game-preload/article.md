The captain has been shouting at a box for three days.

![Captain Biscuit, a pirate parrot, shouts "Open up!" at a locked chest labelled Kraken Bay, 90 GB](images/open-up.jpg "Day three of the negotiations.")

In the box is his new game. Ninety gigabytes, fully downloaded, sitting right there on his beach. Minutes played so far: zero.

![The lid of the chest shows: played, 0 min](images/zero-minutes.jpg "Technically he owns it.")

I know this from the log of Barnacle, a crab who sails with him and writes everything down. Kraken Bay is an invented game, but the captain's problem is real. You preload a big game days before release, the bar says 100%, and the thing still won't start. So why do they send it to you at all, if you aren't allowed in? And what exactly is stopping you?

## Day one: the chest arrives from next door

The game is made at Game HQ, a long way off. But the captain's chest didn't come from there. It came from a small island just around the corner.

![Several islands with a copy of the game, and the nearest one sends a chest to the captain](images/islands.jpg "The nearest island does the delivery.")

This is a [CDN, a content delivery network](https://www.cloudflare.com/learning/cdn/what-is-a-cdn/). It's a lot of servers in a lot of cities, each holding a copy of the same files. You get yours from one that is near you. That's faster for you, and it means one poor computer at headquarters doesn't have to serve the whole world.

![CDN: copies close to the players](images/cdn.jpg "Same chest, many islands.")

The parcels are small, by the way. Steam, for example, [splits files into pieces of about one megabyte](https://partner.steamgames.com/doc/sdk/uploading), then compresses and encrypts them. That's why a download can stop halfway and carry on later. Only the missing pieces are fetched.

And there's the word that ruined the captain's week: *encrypts*.

![The chest has a padlock, and the sign says encrypted, scrambled until the key arrives](images/encrypted.jpg "There is a catch.")

## What is really on your disk

It's tempting to think the game is on your computer and there's just a sign on it saying "not yet". If that were true, somebody would remove the sign within an hour.

But the files themselves are scrambled. Valve, the company behind Steam, says it plainly in its guide for developers: preloaded content is [encrypted on the user's disk and can't be played until the game is released](https://partner.steamgames.com/doc/sdk/uploading). If you open such a file you don't see a kraken. You see noise.

![A screen above the chest shows only random signs, and the captain stares at it](images/noise.jpg "Ninety gigabytes of this.")

So you have everything and nothing. All the bytes are there, in the right number and in the right order. Without the key they mean as much as static on an old television.

## Day two: he tries to guess the key

Pirates don't wait. The captain gets himself a pile of keys and starts trying them.

![The captain sits next to a heap of keys and tries one after another](images/keys-tried.jpg "The optimistic phase.")

Barnacle does the maths. A modern cipher such as [AES](https://csrc.nist.gov/pubs/fips/197/final) can use a key that is 256 bits long. Every bit is a zero or a one, so there are 2 to the power of 256 possible keys. That's a number with 78 digits.

![A blackboard: 2 to the power of 256 possible keys](images/possible-keys.jpg "The crab is good at this. The captain is not listening.")

Let's be generous and give the captain a machine that tries a billion billion keys every second. He would still need more than a billion billion billion billion times the age of the universe. As Barnacle puts it, the universe isn't old enough.

This is the nice thing about good encryption. The lock doesn't have to be hidden. You can put it on the beach in front of a million pirates and go to bed.

## Day three: he moves the clock

All right, thinks the captain. The game opens at midnight. So let's have midnight.

![The captain turns the hands of his own clock](images/own-clock.jpg "A classic. We've all thought about it.")

He turns his clock forward. The lighthouse doesn't even blink.

![The lighthouse keeper, a walrus, points at his own clock: server time](images/server-time.jpg "This is the only clock that counts.")

Setting the date on your computer does work on some things. It has a long and honourable history with phone games where you wait for carrots to grow. But it only works when the program asks *your* clock. Here the key isn't on your computer at all, and the computer that has it doesn't care what time you think it is. It looks at its own clock.

And on Steam there isn't even an automatic moment. The developer has to press the release button. Games there [don't release themselves](https://partner.steamgames.com/doc/store/releasing). So somewhere a tired person clicks on a green button, and half the world starts shouting.

It's a good rule for anything you build yourself: never let the visitor's device decide what time it is, what something costs, or whether somebody has paid. We had the same thing with the [ticket bots and the opening second](/blog/tatkal-tickets-gone-how-to-stop-bots).

## "Just one key. Just for me."

Now he begs. One early key, for one very nice captain. What harm could it do?

![The captain dreams of a single key, and behind him are many other players with chests](images/one-key.jpg "Look behind you, captain.")

Barnacle tells him to look around. Everybody on this beach got the same files. That's the whole point of all those islands: one set of files, copied everywhere. And if the files are the same, then the same key fits them all.

![All the chests on the beach have the same lock](images/same-lock.jpg "Same chest, same lock, same key.")

Couldn't everybody get their own lock? Sure. But then every chest would have to be packed separately, a million different versions of ninety gigabytes, and the islands could no longer hand out copies. The shared lock is what makes the delivery cheap.

The price is that the key must be guarded like a treasure. If it slips out once, the whole beach is playing.

![One key slips out and the chests open](images/beach-playing.jpg "And that was the release date.")

That's not just theory. In March 2026 a big PC game [leaked two days before launch](https://www.pcgamer.com/games/action/steam-build-of-death-stranding-2-leaks-two-days-ahead-of-launch/) because, as PC Gamer put it, something went wrong with the preload process. The idea of the lock is sound. You do have to remember to close it.

## So why send it early at all?

If it's so risky, why not simply wait and let everybody download at midnight?

Barnacle has counted that too. Take a million players who all want ninety gigabytes at the same moment.

![A server surrounded by boats, with a sign: 1,000,000 times 90 GB](images/million-boats.jpg "The harbour before it sank.")

That's 90 petabytes. To get that out within one hour you'd have to send about 200 terabits every second. And even if somebody managed that, you wouldn't be done: with a 100 megabit line at home, ninety gigabytes take about two hours. If all goes well.

So they split the job. The heavy part travels early and slowly, the important part late and fast.

![A pair of scales: 90 GB days early on one side, 32 bytes at midnight on the other](images/scales.jpg "Barnacle's favourite picture.")

| | The chest | The key |
|---|---|---|
| Size | 90 GB | 32 bytes |
| When | Days before | At release |
| Where from | The nearest island | The lighthouse |
| Secret? | No, it's locked anyway | Very much so |
| For a million players | 90 petabytes | 32 megabytes |

Look at the last row. 256 bits are 32 bytes, which is shorter than this sentence. A million of those are 32 megabytes, about as much as a handful of phone photos. In practice there's a bit of wrapping around it, a login and a check that you've bought the game. It's still nothing compared with the chest.

The peak has disappeared. The same amount of data has been moved, but over several days, when the harbour is quiet.

## Midnight

The lamp goes on. One tiny key, for every chest on the beach at once.

![At twelve the lighthouse sends the key down its beam](images/midnight.jpg "Thirty two bytes, by lighthouse.")

Click. The captain screamed so loudly that a seagull fainted.

![The chest is open, confetti flies, and the captain throws his wings up](images/click.jpg "Worth it, he says.")

And then the screen said: *unpacking*.

![The screen says unpacking, 3 percent, and the captain can hardly keep his eyes open](images/unpacking.jpg "The part nobody mentions.")

This surprises people every time. The key is there, but ninety gigabytes of noise first have to be turned back into a game. Your computer has to read everything, decrypt it, unpack it and write it to disk again. That's work for your processor and above all for your drive. On a fast SSD it may be a matter of minutes. On an old hard disk you can go and cook something.

Three small things help:

- **Leave some space free.** Unpacking may need more room than the game itself, at least for a while.
- **Use your fastest drive** for the game, if you have more than one.
- **Look for a small update** just before release. Changes made during the preload also arrive encrypted and wait for the same moment.

The captain had been awake for three days. He fell asleep at four percent.

![The captain sleeps, and the crab is playing Kraken Bay](images/crab-plays.jpg "Score: 700. Witnesses: none.")

The crab played first. Please don't tell him.

## You'll see this trick everywhere

Send the big thing early, and the small thing that makes it valid at the last second. Once you know it, you'll find it in many places. Apps often ship with a new feature already built in, switched off, until a server says "now". A film can reach the cinema days ahead on a locked disk, and the key comes separately. Even an exam paper in a sealed envelope is the same idea, only with glue.

And it's the reverse of what we saw at the [toll gate that opens before you've paid](/blog/why-fastag-gate-opens-before-you-pay). There the fast part comes first and the heavy part is done later. Here the heavy part comes first. In both cases somebody asked the same good question: what really has to happen in this one second, and what doesn't?

Which game kept you up till midnight? Tell us in the comments. Barnacle is keeping a list.
