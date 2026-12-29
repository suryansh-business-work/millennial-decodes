Contessa Finch did everything right. She put on her best dress, she arrived early, and when the clock struck ten she was standing in front of a chair. One second later every chair in the ballroom was taken. Not one of them by a guest.

![The clock strikes ten and a sign says: all taken](images/all-taken.jpg "Ten o'clock, plus one second.")

Then one of the lucky ones scratched his chin, and his mask slipped. Behind it there were gears.

![A cat mask slips from the face of a dancer](images/mask-slips.jpg "Very good manners. No pulse.")

If you have ever tried to get a last-minute train ticket in India, you know this ball. It's called Tatkal, it opens at ten in the morning for the AC classes, and by the time your page has loaded it's over. People blame their internet, their phone or their thumbs. The numbers say something else.

## Two of three

In July 2026 the railway minister answered a question in the Lok Sabha about the national booking site. In June alone it had received 19.12 billion requests, and [12.61 billion of them came from bots](https://www.millenniumpost.in/amp/nation/bots-accounted-for-over-57-of-railway-booking-requests-in-6-months-669317). That is 65.95 percent. Two of three.

![Three cards on a board: bot, bot, guest](images/two-in-three.jpg "June 2026, counted by the Ministry of Railways.")

One thing has to be said about this number, because it is easy to misread. A request is not a ticket. The 12.61 billion are the ones that were recognised and blocked. They don't tell us how many seats went to machines. What they tell us is how crowded the door is, and who does the pushing.

It also comes in waves. An earlier report said that bots make up [up to half of all login attempts](https://www.deccanherald.com/amp/story/india%2Frailways-to-mandate-e-aadhaar-for-tatkal-tickets-3572082) in the first five minutes of Tatkal. That's exactly when you are there too.

So how do you build a door that lets in Contessa and stops the gears? In the reel we tried it with four ideas. All of them exist and are used somewhere. Putting them together for a train ticket is our own thought experiment.

## Idea one: look at the footprints

Three dancers. Same dress, same mask. Two are machines. Asking "are you human?" doesn't help, because all three say yes.

![Three dancers with the numbers one, two and three](images/three-dancers.jpg "One of them is real. Take your time.")

So don't look at the mask, look at the floor. One and three make the same step with the same gap, again and again. Number two hesitates, takes a wrong turn and nearly falls over.

![Footprints on the ballroom floor: two tracks are perfectly even, the one in the middle wobbles](images/footprints.jpg "Two rulers and a human being.")

Being bad at something is surprisingly hard to fake. When you move a mouse, you overshoot and correct yourself. When you type, some letters come fast and others don't. A simple script goes in a straight line and types like a sewing machine. Looking at such patterns is called a *behaviour check*.

![A board compares mouse and typing: the machine draws a straight line, the real guest a wobbly one](images/mouse-and-typing.jpg "Left: how the mouse moves. Right: the rhythm of the keys.")

It has two weak spots. The first: bots learn. A script can be told to wobble. The second one is worse, and he wears a top hat.

## Count Snail is not a bot

Count Snail glides. No steps, no hesitation, a perfectly even line. The meter at the door goes straight to red. And he is as real as anybody in the room.

![Count Snail in front of a meter that shows: too even](images/count-snail.jpg "Suspicious, and completely innocent.")

He exists in real life as well. Somebody who can't use a mouse and does everything with the keyboard. Somebody with a screen reader. Somebody who lets the browser fill in the form because they've typed that address two hundred times. To a behaviour check they all look odd.

Engineers call this a *false positive*, and it's the mistake that hurts most here. A bot that slips through takes one seat. A person who is thrown out by a machine, at one minute past ten, without a reason and without anybody to ask, has lost everything.

That's why a good check gives a score and not a verdict. Google's reCAPTCHA works like this in its [newer version](https://developers.google.com/recaptcha/docs/v3): it returns a number between 0 and 1, and the site decides what to do with it. And the right thing to do with a bad score is not "out". It's "one more test, please".

## Idea two: a small job at the door

The second test in our ballroom is a music box. Give the handle one turn, and the door opens.

![Count Snail turns the music box once and the door opens](images/one-turn.jpg "One of one. Welcome.")

For a guest that's nothing. But the machine doesn't want one chair, it wants a thousand. So it has to turn a thousand times, and its spring runs down.

![The machine at the music box: 21 of 1,000 turns](images/thousand-turns.jpg "Twenty-one. Only 979 to go.")

This is *proof of work*. Your browser gets a little puzzle that can only be solved by trying. The trick, in the words of one company that sells such checks: it has to be [cheap to verify, but expensive to compute](https://friendlycaptcha.com/docs/explanation/proof-of-work/). You don't notice it. It runs in the background while you type your name.

Let's do the sums. Say the puzzle takes one second.

| Who | How many tries | Computing time |
| --- | --- | --- |
| You | 1 | 1 second |
| A small bot | 1,000 | Almost 17 minutes |
| A big one | 1,000,000 | More than 11 days |

That looks wonderful, and it's the point where I have to pour some water into the wine. The bot's owner can rent computers. With ten of them, the 17 minutes shrink to under two. And if you make the puzzle harder, the first to suffer is the person with the old phone. Proof of work doesn't stop anybody. It sends a bill. For somebody who fires off billions of requests, that can be enough. For somebody who earns well on every ticket, it may not be.

So we also have to take away the thing that makes speed worth paying for.

## Idea three: the hall opens early

Why does everybody push at ten? Because at ten the first one wins. As long as that's the rule, a machine will always beat a thumb.

So change the rule. The hall opens at a quarter to ten. There's a fire, there are armchairs, nobody has to run. And at ten, everyone who is inside draws a number.

![Contessa has drawn number 48, the machine has number 133](images/draw-a-number.jpg "The machine was first in the hall. It didn't help.")

This is a *virtual waiting room*, and you may have sat in one when you bought concert tickets. One of the best-known providers describes it like this: whoever comes early sees a countdown, and when the sale starts, [the visitors are put into a random order](https://www.queue-it.com/pre-queue/). Whoever arrives later joins at the back.

I find this the most beautiful idea of the four, because it doesn't fight the bot at all. The bot may be as fast as it likes. It has simply become useless to be fast.

There's a catch, of course. If numbers are drawn, you don't need speed any more, you need many lots. A machine that comes in with a hundred masks draws a hundred numbers. So a draw only works together with a second rule: *one person, one place*. That's where identity comes in, and the railway has gone down this road. Since July 2025 you need an account that is [verified with Aadhaar, and a one-time code](https://www.newsonair.gov.in/railways-announces-new-rules-for-tatkal-tickets-aadhaar-based-otp-authentication-must-from-july-1), to book Tatkal online. Agents have to [stay out for the first half hour](https://www.deccanherald.com/amp/story/india/explained-all-you-need-to-know-about-the-new-rules-for-tatkal-ticket-booking-3582881).

## Idea four: show people the line

Sixty chairs. You've drawn number 48. So one of them is yours, and you can breathe out.

![A sign says: 60 chairs, you are 48](images/forty-eight.jpg "The nicest sign in the building.")

And number 90? He won't get a chair tonight, but he knows it right away. He can take the bus or try another train while there's still something to be had. What drives people mad isn't the "no". It's the little wheel that turns for four minutes and then says "please try again".

![A guest with a suitcase stands in front of a sign: 60 chairs, you are 90](images/ninety.jpg "Not tonight. But he knows it at one minute past ten.")

Technically this is the cheapest of the four ideas. The system knows your number anyway. It just has to tell you. (How it feels to watch your number get smaller is a story of its own. [Suki the sloth can tell it](/blog/how-rac-ticket-becomes-confirmed).)

One thing didn't fit into the reel. When it's your turn, the chair has to stay yours while you pay. Shops solve that with a hold: the seat is reserved for a few minutes, a timer runs, and if you don't pay, it goes to the next in line. Without this, you can win the draw and still lose the race, only this time against your bank.

## What none of this can do

![The doorman next to a sign: just our idea, not the real site](images/just-an-idea.jpg "The doorman insists on this sign.")

This is our sketch, not a description of how the railway's site works, and nobody has asked us for it. It also has a limit that no engineer can move: there are still sixty chairs. If a thousand people want them, 940 go home. A fair door doesn't make the room bigger. It only decides whether you lost against another guest or against a spring with a key in its back.

But that difference matters. Look at what each idea takes away from the machine:

| The machine is good at | What takes it away |
| --- | --- |
| Looking like a guest | Checking behaviour, with a second chance |
| Trying a million times | A small job for every try |
| Being the fastest | A waiting room and a draw |
| Coming in a hundred masks | One person, one place |

None of the four is enough by itself. A behaviour check without a second chance throws out Count Snail. A draw without identity is a lottery for whoever owns the most masks. If you're ever asked in an interview how you would protect a flash sale, that's a better answer than the name of any product: ask what the attacker is good at, and make exactly that worthless.

And the machine? We didn't throw it away. Something that keeps time so perfectly has a place in every orchestra.

![The machine as a metronome, with Contessa and the others around it](images/metronome.jpg "Finally a job where being even is a talent.")

Now it's your turn. You're the doorman, and you may add one rule of your own to the ball. Which one? Tell us in the comments.
