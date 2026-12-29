Three frogs have bought the same seat at the opera. All three of them have turned up.

![Hopper, Croak and Lily, three frogs, sit squeezed together, each holding a ticket for seat 7](images/same-seat.jpg "One seat. Three tickets. No smiles.")

In this theatre the seats are lily pads, and a lily pad holds exactly one frog. You can work out what happens next.

![The lily pad has sunk, the three frogs are in the water, and three tickets for seat 7 float above them](images/which-app.jpg "The overture hasn't even started.")

Hopper used one app, Croak another, and Lily a third. They all tapped seat 7 in the same second, and they all got a ticket. So which app made the mistake?

It's a nice puzzle, because the honest answer is: none of them. And if you've ever wondered why a seat disappears just when you're about to pay, you'll find the reason in the same pond.

## Three notebooks

Nobody lied. Each app looked into its own notebook. In each of them seat 7 was free. So each app sold it and wrote it down. In its own notebook.

![Three apps sit in the reeds, each with its own notebook open at seat 7](images/notebooks.jpg "Very tidy. Very separate.")

The first app knew that seat 7 was sold. The other two had no idea. How could they?

![In two notebooks seat 7 is sold, in the third it's still free](images/double-booking.jpg "The third one is about to make somebody very happy.")

This is called a *double booking*, though here it's a triple. And it's worth noticing that a better app wouldn't have helped. Each one could be perfectly programmed, with a lock on every page of its notebook. A lock in your own notebook doesn't stop anybody who writes in another one.

People who build such systems walk into this more often than you'd think. They add a clever lock inside their own app, test it with their own app, and it works beautifully. Then a second app starts selling. Or the lady at the counter does.

## One book, one window

So the theatre changes the rules. There's one book now. It lies at one window, and behind it sits Grandpa Newt.

![Grandpa Newt at the box office with one big seat list](images/box-office.jpg "He's been here since the pond was a puddle.")

The apps don't own any seats any more. They have pretty pictures, they know your name, and they take your payment. But whether seat 7 is free is something they can only *ask*.

![Single source of truth: the three apps stand around the one book](images/one-truth.jpg "One place decides.")

This is called a *single source of truth*. For cinemas and theatres it's the sensible way round: the house keeps the list, because the house has the chairs. The apps on your phone are windows onto that list, and so is the counter in the foyer.

It sounds almost too simple. But a surprising number of problems in software come down to two lists that both think they're the real one. You may know it from home, with one shopping list on the fridge and one on the phone, and three packets of butter.

## Same frogs, same second

Take two. The three frogs tap again, at the same moment.

![Three dragonflies carry the requests from the frogs to the box office](images/same-second.jpg "Express delivery, by dragonfly.")

But at one single window there's no such thing as the same moment. Somebody is always first. If you look closely enough, one of the requests arrives a tiny bit earlier, and if they really do arrive together, they still have to queue.

![The dragonflies at the finishing line, and Hopper's is a nose ahead](images/by-a-hair.jpg "Photo finish.")

It's Hopper, by a hair. And now comes the step that matters. Newt checks whether the seat is free *and* marks it, in one single move.

![Newt has checked seat 7 and written down Hopper's name](images/seat-free.jpg "Look and write. Nothing in between.")

Why is that so important? Imagine he did it in two steps. He looks: free. He puts down his glasses, looks for the pen, and in the meantime somebody else at the window asks as well. Also free! With two steps there's a gap, and at eight o'clock on a Friday evening somebody will be standing in it.

![Atomic check: Hopper gets a tick, the other two get a cross](images/atomic.jpg "One yes, two no. No discussion.")

An *atomic check* has no gap. "Atomic" is meant in the old sense here: it can't be divided. We had the same move with [the last blanket in the ant colony](/blog/how-quick-commerce-delivers-in-minutes). Databases can do this out of the box, and so can fast memory stores such as Redis, whose [SET command](https://redis.io/docs/latest/commands/set/) can be told: write this down, but only if nothing is there yet. In the same command you can also say when the entry should vanish again. Which brings us to the candle.

## It's not yours yet

So is the seat Hopper's? No. It's *on hold*.

![Hopper has paid nothing yet, and seat 7 is marked](images/on-hold.jpg "Almost. Please don't celebrate yet.")

There's a good reason for that. Between tapping a seat and paying there's a while in which you look for your card, wait for a code, or ask your sister whether she really wants to come. During that time nobody else should get the seat. But it can't stay blocked for ever either. Otherwise anybody could tap a hundred seats, go to bed, and leave the theatre empty and sold out at the same time.

So Newt lights a candle. As long as it burns, the seat is kept for Hopper. If he pays in time, it's his. How long that takes is up to each house, and the countdown on your screen shows you roughly how much is left.

And Hopper drops his phone in the pond.

![Hopper's phone falls into the water while the candle is burning](images/phone-drops.jpg "Plop.")

## The fish

Puff. The candle is out. Seat 7 is free again, and Lily, who has been waiting politely, takes it.

![The candle has gone out, seat 7 is free, and Lily is ready](images/time-up.jpg "Patience, and good timing.")

Meanwhile, at the bottom of the pond, a fish has found the phone. It's curious. It presses *pay*.

![A fish looks at the phone on the bottom of the pond. The screen says seat 7, pay](images/fish-pays.jpg "What does this button do?")

Now we have a payment without a seat. It's a silly picture, but this happens all the time without any fish, when the bank is slow or your train goes into a tunnel. The money arrives, but the hold has run out.

What should Newt do? Throw Lily out? She did everything right. So there's only one fair answer: the seat stays with Lily, and Hopper gets his money back.

![Too late: seat 7 belongs to Lily, and Hopper gets a refund](images/refund.jpg "The coin comes back. The seat doesn't.")

A good system thinks of this beforehand. Some give the hold a little extra time as soon as you start paying. But there'll always be a payment that comes even later, and for that you need the way back. If yours is stuck, here's [what happens when a payment fails and the money is gone](/blog/upi-payment-failed-money-deducted).

| What you see | What it really means |
|---|---|
| Seat is green | It was free a moment ago |
| Seat selected | You've asked for it, or not even that |
| Countdown running | It's on hold for you |
| Payment successful | The bank has said yes |
| Ticket with a code | *Now* the seat is yours |

## The reflection in the water

One question is left. Why does the app show you a free seat that's already gone?

![Croak looks at his phone, and seat 7 has just gone](images/gone.jpg "It was green. He saw it.")

Because what you see isn't the book. It's a reflection of the book.

![Above is the theatre's book, with seat 7 taken. Below, the reflection in the app still shows it as free](images/reflection.jpg "Above: now. Below: a moment ago.")

When a big film opens, thousands of people are looking at the same seating plan. If each of them asked Newt every second, he'd never get round to selling anything. So the app fetches a picture of the plan and shows you that, and after a while it fetches a new one. In between, the picture gets old. Only by seconds, but on a Friday evening that's a long time.

That isn't a bug. It's a deal. The picture may be a bit old, as long as the *decision* is always made from the real book. Looking is allowed to be quick and a little wrong. Buying isn't.

You'll find this split nearly everywhere. The number of likes under a video may be out by a few. Your account balance may not be.

## Showtime

In the evening Lily shows her ticket. It's checked in the same book, at the same window, and that's why there's no argument this time. Hopper gets a reed, which is a standing place with a view.

And Croak? He never needed a seat.

![Croak stands on the stage and sings](images/the-show.jpg "He is the show.")

A few things to take along for your next booking:

- **Decide first, then tap.** Once you've got the hold, time is running.
- **Log in and have your payment ready** before you choose a seat.
- **Don't trust the green seat** until the countdown starts.
- **If you paid too late**, look for the refund before you write an angry message. A good system has already started it.

If you want to know what happens when ten thousand frogs come at once, and half of them are robots, read [the story about Tatkal tickets](/blog/tatkal-tickets-gone-how-to-stop-bots).

Have you ever lost a seat on the payment page? What was it for? Tell us in the comments. Hopper would like to know that he isn't the only one.
