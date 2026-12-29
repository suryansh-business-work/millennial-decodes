Crunch. Rubble, a large and clumsy stone golem, has just put his foot through the floor of a temple. It isn't any floor. It's a giant QR code made of black and white tiles, and it's the lock of the door behind him.

Tessa, the gecko who laid those tiles one by one, can't look.

![Rubble the golem stands with one foot in a broken floor of black and white tiles while Tessa the gecko stares](images/foot-in-code.jpg "One careless step, and a piece of the code is gone.")

There's a big hole in the pattern now. Tiles are lying everywhere. And the door opens anyway.

![The temple door behind Rubble and Tessa stands open](images/door-opens.jpg "The code is broken, and the door doesn't seem to mind.")

You have seen this yourself. The QR code at the tea stall is scratched, stained and half covered with tape, and your phone still reads it in a blink. That's not luck. It was planned that way in 1994. So how can something be read when a piece of it is missing?

## Three guards in three corners

Before a phone can read anything, it has to find the code. The camera sees a table, a hand, a poster and, somewhere in there, a small square.

That's the job of the three big squares in the corners. Their name is **finder pattern**.

![The floor from above with a guard in three of its corners and the label Finder pattern](images/finder.jpg "Three guards, three corners. The camera looks for them first.")

If you draw a line through the middle of such a square, you always cross dark, light, dark, light, dark, with widths of 1, 1, 3, 1, 1. This holds from every side and at every angle. The inventors at the Japanese company Denso Wave didn't pick these numbers by chance. They [studied piles of printed matter](https://www.qrcode.com/en/history/) such as flyers and magazines, day after day, and chose the ratio that turned up least. So when a camera sees it, it's almost certainly a QR code.

Now, why three corners and not four? Because the empty one is useful as well.

![Tessa points at the fourth corner, which has no guard and is marked with a question mark](images/empty-corner.jpg "The corner without a guard is a clue, not a mistake.")

With four equal corners, a square looks the same whichever way you turn it. With three, there is only one way to put it right. The empty corner tells the phone which way is up. So turn the code, tilt it, scan it upside down. It doesn't matter.

![The floor is tilted and turned, with a yellow arrow that shows its real top](images/tilted.jpg "Even upside down, the three guards give the direction away.")

## A ruler made of dots

Next, the phone has to know where each little tile begins and ends. That's harder than it sounds, because you never hold the camera perfectly straight. The tiles at the back look smaller than those in front.

So there's a ruler inside the code. Between the guards runs a line that goes dark, light, dark, light, without a break. It's called the **timing pattern**.

![Tessa walks along a line of tiles with a yellow ruler, under the label Timing pattern](images/timing.jpg "Dark, light, dark, light. Every change is one step on the ruler.")

The phone counts the changes. Now it knows how many tiles there are in a row and how wide one is, and it can lay a grid over the whole square.

![A glowing grid lies over all the tiles of the floor, including the hole](images/grid.jpg "With the grid in place, every tile has an address. Even the missing ones.")

The smallest QR code has 21 by 21 tiles. The largest has [177 by 177](https://www.qrcode.com/en/about/version.html). Most of the ones you meet in shops are somewhere near the small end.

## Dark is one, light is zero

Now it can read. Every dark tile is a **1**, every light tile is a **0**.

![Tessa holds a magnifying glass over the tiles, with the digits 1, 0, 1 above them](images/one-zero-one.jpg "One, zero, one, and then the hole.")

Eight of these make one small unit, which the makers of the code call a codeword. A codeword can be a letter, or part of a number. Put them in a row, and you get the message.

There's one small extra step. Before the code is printed, a simple pattern flips some of the tiles, so that there are no big black or white patches that would confuse a camera. The phone knows which pattern was used, because that's written next to the guards, and it flips them back.

So Tessa reads: one, zero, one. And then she reaches Rubble's hole. No dark, no light, nothing.

## The spare tiles

Here comes the clever part. When Tessa built the floor, she didn't only lay the message. She also hid **spare tiles** in it, which are worked out from the message itself.

Take a tiny example. The message is three numbers, and the spare holds their sum:

3 + 5 + ? = **12**

![Tiles with 3, 5 and 4 stand in a row, and a golden spare tile shows 12](images/four.jpg "The spare tile remembers the total. That's enough to find the lost one.")

The lost number must be 4. You didn't need to find the broken tile. You could calculate it from the ones that were left.

![The hole in the code is filled with golden tiles, and Tessa cheers](images/repaired.jpg "The missing part is back, and nobody had to pick it up from the floor.")

Real codes need more than a simple sum. With one sum you can bring back one lost number, but only if you know which one is lost. A stain can also turn a light tile dark, and then the phone reads something wrong without noticing.

So QR codes use a method called [Reed-Solomon](https://www.qrcode.com/en/about/error_correction.html). It stores several of these check values, and they work like different sums over the same numbers. Together they can tell which parts are wrong and what they should have been. The same idea keeps a scratched music CD playing.

## How much can you break?

Rubble hears all this and draws the wrong conclusion. If the floor repairs itself, it must be unbreakable. So he puts up a disco ball and starts to dance.

![Rubble dances under a disco ball while a meter shows 27 percent damage near a line marked Limit 30 percent](images/limit.jpg "The meter is climbing, and Rubble is having the time of his life.")

But every spare tile takes up space. Whoever makes the code has to choose how many to pack in, and there are four levels:

| Level | Can repair about | Good for |
|---|---|---|
| L | 7% | Clean places, a lot of text |
| M | 15% | The most common choice |
| Q | 25% | Dirty places, such as factories |
| H | 30% | Rough places, or a logo in the middle |

So even the toughest code gives up at around **thirty percent**. One stomp too many, and the door stays shut.

![The damage meter shows 35 percent and Rubble looks shocked](images/too-much.jpg "35 percent. Now even the spare tiles can't help.")

That number has some small print. It counts the codewords, not the area you see, and it only covers the message. If you tear off one of the corner guards, the phone may not even notice that there's a code. A small tear in the wrong place can do more harm than a big stain in the right one.

This is also how shops can put a logo in the middle of their code. The logo is damage. The spare tiles repair it every single time.

## So what's behind the door?

Tessa fixes the floor. The door opens, and Rubble runs in, because surely there's a treasure.

There's a signpost. It says "Tile Shop".

![Rubble stands in a dark room in front of a signpost that reads Tile Shop](images/sign.jpg "All that work for a sign.")

That's all a QR code ever holds: **a bit of text**. Very often the text is a web address, and your phone offers to open it. It can also be a Wi-Fi password, a phone number or a plain sentence.

![A board with the words Tile Shop hangs above the signpost, next to Rubble](images/inside.jpg "Take the tiles away, and this is what's left: two words.")

The code doesn't know if the text is true, and it can't tell a good address from a bad one. It's only a very sturdy way to write something down.

## The payment QR in the shop

What about the one next to the cash box? There's no money in it either. It holds a line of text with the shop's payment ID and name, so in short, **who gets paid**.

![Rubble looks at a QR code with the label Pay here on a shop counter, held by Tessa](images/pay-here.jpg "No money inside. It only says where the money should go.")

It's an address on an envelope. Anyone can print an address. A cheat can print their own and stick it over the real one. The scan works perfectly, and your money goes to a stranger. So before you type your PIN, read the name on the screen.

![A phone shows that 340 rupees are being paid to Tessa Tiles, with the name marked in red](images/name.jpg "Two seconds that are worth it: is this really the shop you're standing in?")

There's one more trick to know. Somebody writes, "Scan this code to get ₹5,000." But a payment QR says who gets paid, and the one who scans is the one who pays. **You never scan a code, and you never type your UPI PIN, to receive money.**

![A yellow poster promises 5,000 rupees for a scan and is stamped with the word Never](images/scam.jpg "If you have to scan and type your PIN, the money is leaving you.")

The payment system has closed one similar door already. Since October 2025, private people [can't send each other "collect" requests](https://yourstory.com/2025/08/npci-to-ends-p2p-collect-requests-on-upi-by-october-amid-fraud-concerns) on UPI any more, because cheats used them to make people approve payments by mistake.

What really happens after you press Pay is a longer story. We told it in [UPI said paid, but no money had moved yet](/blog/upi-paid-but-no-money-moved).

## The last crash

The temple has its floor back. Rubble feels bad about the whole thing, so he builds Tessa a brand new code, all by himself. He steps back to admire it, trips over a box and falls right through it.

![A new QR code with a hole, tiles in the air and an unhappy Rubble below](images/trips.jpg "It was perfect for about four seconds.")

Tessa takes out her phone. It still scans.

![Tessa and Rubble below the damaged code, with a green tick at the corner](images/still-scans.jpg "Three guards, one ruler and enough spare tiles.")

The picture above is a real QR code, with a real hole in it. Point your phone at it, or pause the video near the end. What does it say?
