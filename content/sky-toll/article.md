You drive up to a toll plaza. The barrier lifts, you roll through, and you check your phone. Nothing. The balance is the same as before. Some kilometres later, when you have already forgotten about it, the message arrives: ninety rupees gone.

So for a while there, you had used the road and not paid. Who let you through for free?

The gate did, and on purpose. It is one of my favourite examples of good engineering hiding in plain sight, because the whole trick is about *not* doing something at the moment everybody expects it. The reel shows it in two minutes. Here is the longer version, with the parts I had to simplify, and one rule that is more subtle than most headlines about it.

![A fox in a car waits at the toll gate next to a penguin guard](images/toll-gate.jpg "Kit is at the gate. The money is not moving yet.")

## First, what the sticker does

FASTag is the sticker on the windscreen of nearly every car in India. It has a small chip with a number in it. A reader above the lane picks up that number, and the number leads to a bank account or wallet at whichever bank gave you the tag.

This happens a lot. NPCI, the organisation that runs the system behind it, counted about 366 million toll payments in November 2026, according to [the figures collected by Dataful](https://dataful.in/datasets/337/). Divide by thirty days and you get roughly twelve million barriers a day.

Keep that number in mind. At twelve million a day, a delay of one second per car is not a detail any more.

## The polite way to do it, and why it fails

Let's design the gate the way most of us would on the first try. The reader sees the tag. The gate asks your bank: does this person have ninety rupees? The bank checks, takes the money and says yes. The barrier opens.

It is correct. It is also a trap, because every car in the lane is now waiting for a computer in another city.

![A bank server with a sign that says "very slow" and a snail on top](images/slow-bank.jpg "One slow server, and every lane in the country has a queue.")

On a good day the answer comes back quickly. On the last evening before Diwali, when everyone travels at once and one large bank has a bad hour, it does not. The cars of that bank's customers stop. So do the cars behind them, whose own banks work perfectly. A toll plaza has no overtaking lane.

There is a simple way to spot this kind of trap in any system. Ask: *what is standing still while we wait, and does it have to?* Here a two-tonne car is standing still for the sake of a ninety-rupee message.

## The flip: go first, pay later

So the gate turns the order around. It lets the car go and settles the money afterwards.

![Two signs: one says "go", the second says "pay"](images/go-then-pay.jpg "First the road, then the money.")

As you pass, the plaza writes a tiny record. Something like this:

```json
{
  "id": "C-9F3K",
  "tag": "SKY0042",
  "lane": 2,
  "time": "19:42:10",
  "amount": 90
}
```

That record goes into a queue, which is exactly what it sounds like: a waiting line, but for records. On the other end, a worker takes them out and hands them to the bank one at a time, as fast as the bank can cope. If the bank is slow, the line gets longer. The cars don't.

Engineers call this *asynchronous processing*. In plain words: the work still gets done, just not while you stand there and wait for it.

You use this all day long without noticing. When you post a video and it says "processing", somebody chose a queue. When a shop confirms your order at once and the invoice arrives a few minutes later, somebody chose a queue. The text message that reaches you ten kilometres after the plaza is the end of that line.

What do you give up? Certainty. When the barrier opens, nobody knows yet whether the money will come. The rest of this article is about living with that.

## The network drops halfway through

The plaza sends your record to the bank. The bank takes your ninety rupees and answers "done". And right then the connection breaks, and the answer never arrives.

Put yourself in the plaza's shoes. It sent something and heard nothing. Did the record get lost on the way there? Or did it arrive, and only the reply got lost? From the plaza's side these two look exactly the same.

The only safe thing to do is to send it again. If the first one was lost, sending again saves the toll. But if the first one arrived, the bank now has two records for one crossing.

![Two identical toll records with the same ID, C-9F3K, in front of the bank](images/same-record.jpg "Same tag, same lane, same second, same ID. One crossing, two pieces of paper.")

Do you pay twice? You shouldn't, and the reason is the most boring field in that record: the ID. It was made once, at the gate, for this one crossing. A repeat carries the same ID. So before the bank takes any money, it checks whether it has seen that ID before. If it has, the copy goes in the bin.

This has a name that sounds much worse than it is: *idempotency*. Do it once or do it five times, the result is the same. A lift button is idempotent. You can hammer it as much as you like, you still get one lift.

![The bank ledger shows C-9F3K, ninety rupees paid, and "copy to bin"](images/idempotency.jpg "The second copy changes nothing.")

In a database, the neat way is to let the database itself refuse the second one:

```sql
BEGIN;
INSERT INTO tolls (id, tag, amount)
VALUES ('C-9F3K', 'SKY0042', 90)
ON CONFLICT (id) DO NOTHING;
-- Take the ninety rupees only if a row was really added.
COMMIT;
```

The check and the payment sit in one transaction, and that matters. If you first look, then pay, and only then write the ID down, two copies that arrive at the same moment can both look, both find nothing, and both pay. That is a classic bug, and it survives testing because it only shows up when things are busy.

I'm showing the pattern here, not the actual code of any bank or plaza. But if you ever build something that takes money, borrow the pattern. Payment services do: [Stripe lets you send an idempotency key](https://docs.stripe.com/api/idempotent_requests) with a request for this exact reason.

## Can you sneak through with an empty tag?

If the gate lets everybody go first, what stops someone with zero rupees?

The gate doesn't check your balance. That would be the slow question again. It asks a much smaller one: *is this tag on the bad list?*

When your balance falls below the limit your bank has set, or your papers are not in order, the bank puts your tag on a list. Officially it is called the exception list. Most people say blacklist, and engineers would say denylist. If your tag is on it, the barrier stays down.

![A raccoon in a car is stopped at the barrier with a red cross above the lane](images/denylist.jpg "Rocco has an empty tag, and the list knows.")

Notice how much cheaper this is. "What is the balance of this person?" needs a bank. "Is this number on a list?" needs a list. And a list can be copied.

So it gets copied. In the design from the reel, every lane keeps its own copy, which is what we call a cache. Now the lane can answer the question by itself, even when the network is down. Cars keep moving, records pile up in the queue, and when the connection comes back, everything gets sent.

![Two lanes, each with its own copy of the list, while the connection to the bank is broken](images/lane-copies.jpg "The line is dead, but both lanes can still decide.")

## The catch: a copy can be old

Every cache comes with the same small print. The copy was true when it was made. That may have been a while ago.

Say your balance hits zero at 7:20 and the bank puts you on the list. The lane made its copy at 7:10. At 7:30 you drive up, the lane looks at its old copy, finds nothing wrong, and lets you through.

Now there is a crossing that should not have happened. Somebody is short ninety rupees. Is it you, your bank, or the toll operator?

You can't solve that with better code, since no copy is ever perfectly fresh. You need a rule that says who carries the risk. And there is one.

## The one-hour rule, without the panic

On 28 January 2025 NPCI sent out [a circular](https://npci.org.in/PDF/npci/netc/2024/NETC-004A-FY-24-25-Changes-to-the-rule-for-declining-transactions-from-tags-in-exception.pdf) that took effect on 17 February. Boiled down, it says a toll payment is declined when both of these are true:

1. the tag was already on the exception list **more than 60 minutes before** the reader saw it, and
2. it was **still on the list 10 minutes after**.

![A timeline: one hour before, you cross, plus ten minutes](images/one-hour.jpg "The rule draws a window around the moment you cross.")

Look at it as an engineer and it is lovely. The sixty minutes are the time everybody gets to refresh their copy. If the tag was listed only twenty minutes ago, the plaza could not be expected to know, so the payment stands. If it was listed three hours ago, the plaza had every chance, so the payment is refused, even if the gate had already opened. The ten minutes at the end are for you: top up right after crossing, and it can still go through.

| When was the tag listed? | What happens to the payment |
| --- | --- |
| Less than an hour before you crossed | It is valid, you pay |
| More than an hour before, and still listed ten minutes after | It is declined |
| More than an hour before, but fixed within ten minutes after | It can go through |

When this came out, a lot of news stories made it sound as if you had to recharge an hour before every trip. The highways authority answered two days later. [Its clarification](https://www.newsonair.gov.in/nhai-refutes-claims-of-fastag-rule-changes) says the circular is about settling disputes between the two banks involved, and that it does not change things for drivers.

A refused payment is not a free ride, though. Since March 2026 [a newer rule](https://nhai.gov.in/nhai/sites/default/files/2026-03/NHAI_Press_Release_18-03-2026.pdf) covers a crossing that was recorded but never paid for: the owner of the vehicle can get an electronic notice. Pay within 72 hours and it is the normal toll. After that it is double. If the notice is wrong, you have the same 72 hours to object.

The same statement held something the reel leaves out. Plazas on national highways run a newer version of the system that sees the status of a tag in real time, so you can recharge right up to the moment you cross. Some plazas on state highways were still on the older version, where the lists are [updated from time to time](https://www.constructionworld.in/transport-infrastructure/highways-and-roads-infrastructure/nhai-ensures-smooth-fastag-payments/69335), and the plan was to move those over too. The stale copy in the reel is about that second kind of place.

So the sensible advice stays boring: keep some money on the tag, and don't cut it close on a state highway.

## What I take away from a toll plaza

I like this example because nothing in it is exotic. A queue, a unique ID, a copied list and a clear rule. Each one answers a question you will meet again in some other system:

- **What are we making people wait for?** Move it out of the way if they don't need the result right now.
- **What happens if this arrives twice?** Something will, sooner or later. Give it an ID.
- **What can we still decide when the network is gone?** Keep a copy of just enough to answer.
- **Who pays when the copy was wrong?** Decide it before it happens, and write it down.

That last one is my favourite, because it isn't a technical question at all. Good systems have an answer to it anyway.

Next time you pass a toll, count the seconds between the barrier and the message on your phone, and tell me in the comments. You are measuring somebody's queue.

And if you like taking everyday things apart, there is a pizza waiting for you: [why one order can need six databases](/blog/one-pizza-order-six-databases), and why you probably shouldn't start with six.
