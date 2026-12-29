Ten o'clock sharp. Gribble, a pink monster with three eyes and one great love, live music, presses the button in the very second the sale begins. Right on time.

So did nine hundred copies of the same slime.

![Gribble the pink monster stands between green slimes with numbers on their fronts](images/on-time.jpg "You were on time. So were they. All of them.")

There are eight hundred tickets. Gribble is number **901**.

![Gribble looks shocked next to a sign that says 800 tickets](images/eight-hundred.jpg "Do the maths. Gribble just did.")

If you have ever tried to get into a big concert, you know this feeling. You did everything right, and there are still thousands in front of you. Let's look at the line from above, at the slime inside it, and at the ghost who has to sort it all out.

*The festival is made up, and so are its numbers. The ideas are common ones for online queues. Every ticket company mixes them in its own way.*

## The line, seen from above

This is the view that fans never get.

![A long winding line of green slimes seen from above, with Gribble at the very end](images/from-above.jpg "Somewhere at the bottom right is a small pink problem.")

A line on a computer isn't a row of people. It's a list with a time next to each name. The earliest time goes on top.

![A board with the title Sorted set shows places 1, 2, 900 and 901 with their arrival times](images/sorted-set.jpg "Gribble was 0.9 seconds late. That was enough for place 901.")

The list has a handy form called a **sorted set**. You drop in a name and a time, and it always keeps itself in order. The nice part is how quickly it answers the question "what's my number?". It doesn't have to count from the top. In a line of a million, it needs [around twenty small steps](https://redis.io/docs/latest/develop/data-types/sorted-sets/).

That's the big number on your screen, the one you stare at for forty minutes.

## Why wait at all?

It's a fair question. The internet is fast. Why not let everybody in at once?

Because of the booth behind the gate. Checking a seat, holding it and taking the money is real work. The booth at this festival can serve **500 a minute**. No more.

![A ticket booth with a monster's face and a sign that says 500 a minute](images/booth.jpg "Big mouth, but it can only chew so fast.")

If fifty thousand monsters push in together, the booth doesn't serve them faster. It falls over. Then nobody gets a ticket, not even the ones who were first.

![The booth tips over while the gate stands open and tickets fly around](images/falls-over.jpg "This is what a crashed ticket site looks like from the inside.")

So the gate opens only as fast as the booth works. Five hundred are served, so five hundred may go in. Engineers call it **backpressure**: the slow part sets the speed, and everybody else waits outside, where waiting costs nearly nothing.

![Small groups go through the gate to the booth, one after another](images/backpressure.jpg "A calm booth sells more tickets than a trampled one.")

The page where you wait is kept very simple for the same reason. It's a light page that never touches the booth. A million people can look at it without hurting anyone.

## Round one: nine hundred tabs

Now, about that slime. Copycat steps into the ring.

Its first trick is a simple one. It opened nine hundred browser tabs, and every tab got a place of its own.

![Copycat the slime stands under a screen that counts 900 tabs and the places they get](images/tabs.jpg "One slime, nine hundred tabs, nine hundred places.")

The line did nothing wrong. It was told that a tab is a person, and it believed that.

So Boo, the bouncer, changes one rule. Boo is a ghost in a bow tie and very polite about it. From now on a place doesn't belong to a tab. It belongs to a **phone number that has been checked** with a code.

![Boo the ghost shows a sign that says 1 phone equals 1 place](images/one-phone.jpg "One line on a sign, and the whole game changes.")

Nine hundred copies, one phone. Pop!

![The copies of the slime are pulled together around a phone that says OTP OK](images/pop.jpg "One phone, so one place. The rest melts together.")

If the same number turns up again, it doesn't get a new place. It gets its old one back. That's good for you as well. If your phone dies in the middle, you haven't lost your spot.

## Round two: the home-made wristband

Everyone in the line gets a wristband with their number. So Copycat takes a brush and paints one. Place 2, with a friendly smiley on it.

![Copycat paints its own yellow wristband with place 2 and the label Home made](images/home-made.jpg "Lovely colours. Nobody will notice.")

Boo notices. A real band carries the server's **signature**, and it's worked out from what the band says, together with a key that only the server has. Change one digit, and the signature doesn't fit any more.

![Boo shows a pink wristband with place 2 and a gold seal, under the title Signed token](images/signed.jpg "Anyone can read the band. Only the server can make one.")

It's called a **signed token**. Your browser carries it around, and you're free to look at it. You just can't change it without breaking it.

## Round three: hammering on the door

Copycat has had enough of being clever. It puts on its gloves and hammers on the ticket server's door.

![Copycat punches the door of the ticket server while a counter shows 60 knocks](images/knocks.jpg "Sixty knocks, and no sign of stopping.")

A person refreshes a page maybe a few times a minute. A program does it hundreds of times a second. That makes it easy to spot, and the answer is easy as well. Too many knocks, and you have to wait.

![Copycat sits in a bubble next to Boo and a timer with the words Please wait](images/please-wait.jpg "Fifty seconds in the bubble. Boo is still polite about it.")

That's a **rate limit**. It's also why refreshing like mad doesn't help you. In the worst case, the server takes you for a slime.

| The trick | What stops it | In plain words |
|---|---|---|
| Hundreds of tabs | One checked phone, one place | Count people, not windows |
| A fake wristband | Signed token | A seal that breaks |
| Hammering on the door | Rate limit | Knock too often, and you wait |

## Number two

And Gribble? The copies are gone, so the line gets shorter in a hurry. Nine hundred and one, four hundred, one hundred and fifty. **Two.**

![Gribble holds up the number 2 behind the slime with number 1](images/number-two.jpg "From 901 to 2, without moving a foot.")

At the booth, Gribble picks a ticket, and it's held for **ten minutes**. That's a promise with a timer. If you pay in time, it's yours. If you fall asleep, it goes back on sale for the next one.

![Gribble has a ticket marked Paid while a sleeping bear's ticket still has a timer next to it](images/held.jpg "One has paid. The other one is dreaming, and the clock is running.")

This is why tickets sometimes turn up again at a show that was sold out a minute ago. Somebody's timer ran out. How the last seat never goes to two people is a story of its own: [how seat booking avoids double booking](/blog/how-seat-booking-avoids-double-booking).

## Who counts the tickets?

One more thing has to work while all this is going on. Somebody has to know how many tickets are left, and five hundred monsters are asking every minute.

Picture two of them reaching for the last ticket at the same moment. If both ask "is there one left?" and both hear "yes", there's going to be trouble at the door. So the shop doesn't ask first and take later. It does both in **one single step** that nobody can interrupt: take one off the counter, and tell me if that worked. For the first monster it does. For the second, the answer is no, and that's the end of it.

A held ticket is already off the counter. When the ten minutes run out, it's added back.

## So are the bots gone?

No.

![Copycat with a false moustache and a hat stands at a counter below the words Bots gone](images/bots-gone.jpg "Completely new customer. Never been here before.")

If one phone gives one place, then a hundred SIM cards still give a hundred places. Somebody who makes good money from reselling tickets will simply buy them.

![A wall with a hundred SIM cards and the sign 100 SIMs equals 100 places](images/sims.jpg "The rule still holds. It just got a bill attached.")

But something has changed. A new tab was free. A SIM card isn't, and neither is the work of checking it. **Every fake place costs money now**, and the more it costs, the fewer slimes there are. You see the same fight every morning in [Tatkal booking](/blog/tatkal-tickets-gone-how-to-stop-bots).

The law can help too. In the United States, getting around a seller's ticket limits with software has been [illegal since 2016](https://www.ftc.gov/business-guidance/blog/2025/04/bots-act-compliance-time-refresher).

## Does it help to come early?

Many fans open the page an hour before, to be first. It's natural. It often does nothing.

![Five animals camp in front of tents with the numbers 1 to 5 while Boo floats above](images/camping.jpg "They've been here since last night.")

If only speed counted, bots would win every time, since they're faster than any thumb. So many sales gather everybody who's waiting and **shuffle them** when the doors open. The ticket site Skiddle, for example, [explains to its customers](https://help.skiddle.com/en/articles/6115728-why-am-i-given-a-random-queue-position-i-was-in-the-waiting-room-very-early-shouldn-t-i-be-first) why the early birds get a random number too.

![The numbers above the tents are mixed up under a sign that says Sale starts](images/shuffle.jpg "Sale starts, numbers shuffled. Number one is now in fourth place.")

Not every company says clearly how it does this. In May 2026 there was [a loud argument about Ticketmaster](https://www.ticketnews.com/2026/05/ticketmaster-presidents-queue-comments-open-new-transparency-questions-over-ticket-sales-process/), after its president was quoted as saying that places in its queue aren't random.

What does help, then?

1. Be there a few minutes before the start. Those who come after it usually go to the back.
2. Log in and save your payment details beforehand, because the ten minutes are short.
3. Use one tab and leave it alone. Don't refresh unless the page tells you to.

## Welcome to the show

Gribble gets in. The lights are on, the band is tuning up, and it was all worth it.

![Gribble goes through a gate that says Welcome while Boo waves](images/welcome.jpg "A real ticket for a real monster.")

There's only one small thing. Gribble was number two. Number one was the slime, and it stands right in front.

It's very, very tall.

![A tall green slime fills the picture in front of Gribble at the concert](images/tall.jpg "Fair is fair. The view is another matter.")

Which ticket did you miss, and what number were you?
