Snip has a seat in row four, a phone in his paw and a plan. The film is almost over. He holds the phone up, records the ending, and by morning the clip is everywhere.

He is quite pleased with himself. No name in the video, no face, just the screen.

What Snip doesn't know: while he was recording the ending, the ending was recording him. Inside that wobbly clip there is a message that says where and when it was filmed, down to the quarter of an hour. Nobody in the cinema could see it, and Snip can't see it either, not even if he watches his own clip a hundred times.

![Snip the rat films the screen, and Inspector Lantern says: nice phone](images/nice-phone.jpg "Nice phone. Which show was that again?")

## Why doesn't he steal the file?

That would give him a perfect picture, without the head of the person in front. So why would anybody bother with a shaky phone?

Because the file is no use to him. A film doesn't come to the cinema as an MP4. It arrives as a *DCP*, a digital cinema package, and the picture and sound in it are encrypted. Somebody can carry the hard disk home, and all they have is a few hundred gigabytes of nonsense.

![A trunk with the film, chained and locked](images/locked.jpg "The film, scrambled and locked.")

The key takes a different road. It comes as a small separate file called a KDM, and it's a very picky key. It is made [for one particular player and for a fixed time window](https://en.wikipedia.org/wiki/Digital_Cinema_Package). The key for hall 3 doesn't open the film in hall 4. And on the day after the last show it opens nothing at all.

![A key that only works for server 3 and only from 6 to 12 March](images/one-server.jpg "One machine, a few days, and that's it.")

I like how little trust there is in this design. The driver who delivers the disk doesn't have to be honest. The person at the ticket desk doesn't have to be careful. You could lose the disk on the train.

![Snip opens the stolen trunk and finds only noise](images/noise.jpg "A stolen film without the key.")

But there is one place where every film has to be unlocked, because otherwise nobody could watch it: the screen. So that's where Snip points his phone. And the people who built the system knew that somebody would.

## A touch brighter, a touch darker

Between the locked film and the projector there is a sealed box, the *media block*. It unlocks the film while it is playing, and it reacts badly to being opened. In the same moment it does a second job. It changes the picture a tiny bit.

![A sealed green box next to the lamp of the projector](images/sealed-box.jpg "Sealed for a reason: the film is unlocked in here.")

A little brighter here, a little darker there, spread over the whole picture and over thousands of frames. The rule book for digital cinema demands that even critical viewers mustn't notice it, and they are allowed to compare it directly with the original.

![Snip sees five equal frames, his phone has recorded bright and dark ones](images/looks-the-same.jpg "Your eyes say: all the same. The phone has kept everything.")

You can't see it because your eyes don't measure brightness. They compare. If a whole scene gets half a percent brighter, your brain calmly corrects it, just as it does when a cloud passes. A camera doesn't correct anything. It writes down what it gets.

## From light to numbers

Once you can make something a bit brighter or a bit darker, you can write. Bright is one, dark is zero.

![Bright stands for one and dark for zero](images/code.jpg "Two states are enough to write anything.")

And what does the box write? I looked it up in the [specification of the big studios](https://documents.dcimovies.com/DCSS/0f7d382dabf6e84847ce7e4413f198f25b81af05/Digital%20Cinema%20System%20Specification.pdf) (chapter 9.4.6, if you want something to fall asleep with), and it's surprisingly short:

| Part | Size | What it says |
| --- | --- | --- |
| Time | 16 bits | Which quarter of an hour of the year |
| Place | 19 or 20 bits | The serial number, so which box in which hall |

That's all. 35 zeros and ones.

The calculation behind the time is lovely. A year has at most 366 days, every day has 24 hours, every hour has four quarters. That makes 35,136 possible time stamps. With 16 bits you can count to 65,536, so it fits, and there's room to spare. For the place, 19 bits are enough for about 524,000 boxes.

![Hall 3, 9 March, 21:15](images/hall-date-time.jpg "Hall, date, time. Nothing more is needed.")

The complete code has to be contained in every five minutes of the film. It doesn't help to cut out a favourite scene and leave the rest.

This is called a *forensic watermark*. A normal watermark, like the logo in the corner of a stock photo, says "this belongs to me". A forensic one says "this copy came from there".

## One frame says nothing

If the change is so small that nobody can see it, how does anybody read it from a video that was filmed at an angle, in the dark, with a phone, and then squeezed by three chat apps?

Not from a single frame. In one frame, the noise of the camera is much stronger than the message.

![One frame, full of noise, with a question mark](images/one-frame.jpg "One frame: could be anything.")

The studio has two advantages. It has the original, so it can work out the difference between the leak and the clean film. And it knows which pattern it is looking for.

Then it adds up. This is the part that I find beautiful, because it is so simple. Noise is random: in one frame a spot is too bright, in the next one too dark, and if you add up enough frames it cancels itself out. The message isn't random. It pushes in the same direction again and again. So the noise gets quieter and the code stays where it is.

![After 14,000 frames the bright and dark stripes are clear, with a row of ones and zeros below](images/many-frames.jpg "After 14,000 frames the pattern is clear.")

You know this from daily life. Ask one person how many sweets are in the jar and the answer is useless. Ask a thousand people and take the average, and you're often astonishingly close.

A cinema film has 24 frames a second, so five minutes give you 7,200. The rule book allows up to half an hour of material for a certain answer. And the code has to survive quite a lot: scaling, cropping, compressing, changed colours, and even several recordings mixed into one.

At the end there is a line on the inspector's desk: *hall three, late show.*

## And who was it?

Here the technology stops, and I think it's important to say so. The watermark doesn't know Snip. It has no name, no seat and no phone number. It says where and when, and in that hall there were two hundred people.

![The inspector looks at Snip through a magnifying glass, the hall behind them is full](images/the-rest.jpg "The rest is ordinary detective work.")

The rest is old-fashioned work, and the recording often helps. The angle of the picture shows roughly where the camera was. In our story Snip's ears are in every shot.

This isn't only a story, by the way. In 2024 [The News Minute reported](https://www.thenewsminute.com/kerala/how-piracy-of-a-malayalam-movie-led-to-arrest-of-man-allegedly-linked-to-tamilrockers) on a case in Kerala. According to the report, the police worked out roughly which seat a film had been recorded from and got the phone number from the booking. Then they waited until somebody booked again with the same number. The article doesn't say whether a watermark played a part. But it shows how little is missing once you know the hall and the show.

![Snip's head and ears in front of the screen](images/ears.jpg "Small mistake, big ears.")

It isn't a harmless prank either. Since 2023, recording a film in a cinema without permission can bring you [between three months and three years in prison in India](https://prsindia.org/billtrack/the-cinematograph-amendment-bill-2023), plus a fine that starts at three lakh rupees. Trying is enough.

## The same trick, elsewhere

The idea is older than cinema servers, and once you know it you see it in many places. Map makers used to draw streets that don't exist, to catch people who copied their maps. Companies send a confidential text to ten people with ten slightly different wordings. If the text turns up in the newspaper, one look at the wording is enough.

It never prevents the copy. It only makes sure that the copy tells on somebody. That is often enough, because most people behave quite differently when they know that there's a name on the envelope.

If you're interested in the other half of the story, how to make sure that two copies *do* match: that's what [the banks do with your UPI payments](/blog/upi-paid-but-no-money-moved) every day.

## Your turn

At the end of the reel, five lamps hide a number: bright, dark, bright, bright, dark.

![Five lamps in front of the stage, some bright and some dark](images/lamps.jpg "Bright is one, dark is zero.")

In case you've never read binary, here is how it works. The five places are worth 16, 8, 4, 2 and 1, from left to right. A bright lamp counts, a dark one doesn't. *Bright, dark, dark, bright, bright* would be 16 + 2 + 1, so 19.

And our five lamps? Write your answer in the comments. The inspector is waiting.
