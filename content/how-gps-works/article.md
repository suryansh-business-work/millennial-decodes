Saffi the camel has a perfect map. The well is on it, clearly marked. There's only one thing missing on the map, and that's Saffi.

![Saffi the camel and Orin the gecko in the desert at night, next to a signpost that says well, well, well](images/lost.jpg "Three signs, no help.")

That's the part we have forgotten about maps. A map tells you where everything is. It doesn't tell you where *you* are. For a few thousand years that was your own problem.

![The phone shows the well, and a question mark where Saffi should be](images/perfect-map.jpg "The well is easy. The question mark is the hard part.")

Orin, an old gecko with an observatory, bets his hat that he can find her. Not by looking for her, but by listening to the sky. Your phone does the same thing, many times a day, for one little blue dot. And what it needs for that is, honestly, a bit much: atomic clocks, Einstein, and a black hole.

## The sky never stops talking

About 20,200 kilometres above you, satellites go round the Earth, [twice a day each](https://archive.gps.gov/systems/gps/space/). The American GPS alone had 31 working ones when they were counted in 2023. Other countries have their own, India's is called NavIC, and a modern phone listens to several of these systems at once.

![Satellites shaped like stars call down: over here, hello, me me](images/satellites-talk.jpg "Very chatty. Always the same two sentences.")

Each of them says the same thing all the time: *this is where I am, and this is what time it is.* That's all. They don't know you. They don't know that you exist.

And your phone doesn't answer.

![Saffi and a phone with an ear trumpet, and a sign: sent, 0](images/sent-zero.jpg "It only listens.")

I like this fact because it clears up a common mistake. GPS doesn't track anybody. It couldn't, there's no way back up. It works without a SIM card and without internet. If somebody knows where you are, it's because an app on your phone has worked out the position and then *sent it on*. That's a different story, and [a bee can tell you how a ride app handles it](/blog/ride-app-live-driver-map).

## Late means far

A satellite says "it's exactly 9:41". The message arrives a moment later. A very short moment, about seven hundredths of a second, because it travels at the speed of light. But that delay is everything we need.

![A blackboard: delay 0.07 seconds, light speed 300,000 kilometres per second](images/distance.jpg "The whole trick is one multiplication.")

0.07 seconds times 300,000 kilometres per second makes 21,000 kilometres. That's how far away the satellite is. You know the principle from thunderstorms: count the seconds between lightning and thunder, and you know how far away it is. Only here it's radio waves, and you have to count rather precisely.

## Three circles in the sand

So now Orin knows: Saffi is 21,000 kilometres away from the first lamp. In which direction? No idea. So he draws a circle around the lamp. She must be somewhere on that line.

![A circle in the sand around the first lamp, with Saffi on it](images/one-circle.jpg "Somewhere on this line. That's a start.")

A second lamp gives a second circle. The two cross in two places. Now there are two Saffis, and one of them is wrong. The third lamp decides.

![Three circles in the sand: only one of the crossing points lies on all of them](images/three-circles.jpg "Three circles, one camel.")

This is called *trilateration*. On sand it works with circles. In real space they're spheres: two of them meet in a ring, the third leaves two points on that ring, and one of those is far away from the ground, so it can be thrown out.

No angles, no compass. Only distances.

## Thirty metres to the left there's a cactus

It would be nice if that were all. But the dot lands on a cactus.

![The dot is on a cactus, Saffi stands somewhere else](images/cactus.jpg "Close. Pointy, but close.")

The satellites carry atomic clocks. Your phone has a clock that costs very little, and it's not quite right. How bad can that be? Light covers about 30 metres in 100 nanoseconds. So if your phone is wrong by one ten-millionth of a second, you're standing in the cactus.

![Two clocks: satellite and phone, 0.0000001 seconds off](images/cheap-clock.jpg "One of the two costs more than your house.")

You can't build an atomic clock into every phone. So the engineers did something clever: they treated the error as one more unknown. There are four things we don't know, three for the place and one for the time. For four unknowns you need four measurements. So you need a fourth satellite.

![With a fourth circle all of them cross in exactly one point](images/fourth-lamp.jpg "The fourth one doesn't find you. It fixes your clock.")

With a wrong clock, all distances are wrong by the *same* amount, and four circles don't meet in one point. So the phone turns its own clock until they do. As a side effect it now knows the time almost as well as an atomic clock. That's my favourite part. You wanted to know where you are, and you got the exact time for free.

## Time runs faster up there

Now it gets strange. The clocks in the satellites are excellent, and still they don't agree with the clocks on the ground. Nobody has made a mistake. Time itself runs differently.

![Two clocks: the one next to the satellite is ahead, plus 38 microseconds every day](images/relativity.jpg "Not broken. Just higher up.")

Einstein predicted two effects, and [they pull in opposite directions](https://www.astronomy.ohio-state.edu/pogge.1/Ast162/Unit5/gps):

| Effect | What it does to a satellite clock per day |
| --- | --- |
| It moves fast, so time runs slower | About 7 microseconds behind |
| It's higher up, where gravity is weaker, so time runs faster | About 45 microseconds ahead |
| Both together | About 38 microseconds ahead |

38 microseconds. You can't even blink that fast. But multiply it by the speed of light, as we did before, and you get [more than 11 kilometres](https://physicstoday.aip.org/features/relativity-and-the-global-positioning-system) of error, after a single day. Tomorrow the well would be in another village.

The solution is wonderfully down to earth. The clocks are built to tick a tiny bit too slowly. Then they're launched, time speeds up for them, and from down here they look exactly right.

![Orin adjusts the satellite's clock with a key: set a bit slow](images/set-slow.jpg "Wrong on purpose, so that it's right up there.")

If anybody tells you that the theory of relativity has no use in daily life, ask them how they found your house.

## And the ground doesn't keep still either

One question is left. The satellite says where it is. How does it know? Because stations on the ground watch it and tell it. And how do they know where *they* are?

That sounds like nitpicking, but the ground is not a good place to hold on to. Continents drift by a few centimetres a year. The Earth doesn't turn evenly either. Winds, tides and the molten iron inside make a day a tiny bit longer or shorter.

![The desert breaks in two: plates drift a few centimetres a year](images/plates-drift.jpg "Slow, but not slow enough to ignore.")

So you need something that really doesn't move. In the whole universe there's nothing like that. But there are things that are so far away that you can't see them move.

![A quasar: a black hole with a glowing ring around it](images/quasar.jpg "The brightest eater in the universe.")

A *quasar* is a giant black hole that is having a meal. What falls in heats up and shines so brightly that we can receive it over billions of light years. Seen from here, it stands perfectly still.

Radio telescopes far apart from each other listen to the same quasar. The signal reaches one of them a little earlier than the other. From this difference you can work out how the Earth is turned at that moment. NASA says it clearly: [without these measurements, GPS could not give accurate positions](https://www.earthdata.nasa.gov/news/feature-articles/beacons-sky-help-monitor-earths-orientation-space).

![Two telescopes point at the quasar: first, plus 12 milliseconds](images/telescopes.jpg "The same trick as with the satellites: who hears it first?")

Look at what they do there. They measure a delay and turn it into a position. It's the same idea as at the beginning, only with a black hole instead of a lamp.

## What this means for your phone

A few everyday things make more sense now.

- **Under a roof** the dot jumps around, because the signals are very weak and hardly get through concrete.
- **Between tall buildings** it lands in the next street. The signal bounces off a wall, arrives a bit later, and later means further away.
- **After a flight** it takes a while. The phone first has to find out which satellites are above it.
- **Without internet** it still works. What's missing then is the map. If you're going to the mountains, download it before.

## And Saffi?

Orin does the sums. Four lamps, one corrected clock, a pinch of Einstein, a black hole for reference. The blue dot appears, and it's right next to the well.

![Saffi and Orin next to the well, with the blue dot under them](images/blue-dot.jpg "Found.")

She was standing there the whole time. If you don't believe it, watch the first second of the reel again. Orin has won his bet, so he gets to keep his hat.

![Saffi eats Orin's hat](images/hat.jpg "In theory.")

What's the strangest place your blue dot has ever put you? In a river, in another city, on a roof? Tell us in the comments.
