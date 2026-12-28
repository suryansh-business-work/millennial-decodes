Suki booked a bed for the night. She paid the full fare for it. What she got is half a hammock, and the other half is taken by an elephant.

His name is Mr. Tusk. He is very polite. He snores.

![Suki the sloth squeezed into a hammock next to an elephant, asking: where's my half?](images/where-is-my-half.jpg "Full fare, half a hammock.")

If you have ever travelled at night on an Indian train, you may know Mr. Tusk. Maybe you were Mr. Tusk. The ticket behind it is called RAC, and it looks like bad luck. It isn't, or not only. Behind it there is a line, and the line keeps moving until long after the train has left. Suki starts at number seven, and before the night is over she has a whole bed. Let's see how.

## What RAC means

RAC stands for *Reservation Against Cancellation*. You may board, you have a place to sit, but you [don't have a full berth yet](https://en.wikipedia.org/wiki/Reservation_against_Cancellation). Two passengers share one side lower berth. During the day it's two seats. At night it's a negotiation.

![Suki and Mr. Tusk at the window of the train, with Suki's ticket: RAC 7](images/rac-7.jpg "Suki's ticket. Seventh in line for a real bed.")

Why would a railway sell half a bed? Because it knows its passengers. On every train some people cancel, and some simply don't turn up. If you sold exactly as many tickets as beds, the train would leave with empty beds while people are standing on the platform. So the railway keeps a few berths aside and puts two people on each. In a sleeper coach that's [seven berths for fourteen passengers](https://www.dtnext.in/news/national/train-rac-facility-has-outlived-its-utility-in-era-of-digital-ticket-checking-railway-officials), in 3AC four berths for eight.

Airlines do something similar, only they call it overbooking, and the person who doesn't fit stays at the airport. An RAC passenger at least gets on the train.

## One line, three parts

For the computer, all of this is a single list. At the top are the people with a bed. Then comes RAC. Then the waiting list.

![A bed at the top, the RAC passengers on a platform below, the waiting list on the ground, and a computer watching](images/one-line.jpg "Beds, RAC, waiting list: one line, from top to bottom.")

In our story a red panda has changed his plans and cancels his bed. What happens now is not decided by anybody at a counter. RAC 1 takes the bed, and everybody behind moves up one place. RAC 7 is now RAC 6, and at the end of RAC there's room for the first one from the waiting list.

![After the cancellation the first RAC passenger has the bed and all the others have moved up](images/queue.jpg "One leaves, everybody hops.")

Programmers call this a *queue*, and the rule is as old as the first bakery: who comes first is served first. It's one of the few data structures that every child understands, because every child has been furious at somebody who pushed in.

What I like about it: you don't need to know how many people are behind you, and nobody has to compare anybody. No points, no priorities. Your number says everything.

Two more passengers cancel. Hop, hop. Suki is RAC 4.

![Suki jumps to mushroom number 4 and holds up her tag: RAC 4](images/rac-four.jpg "From seven to four, without doing anything.")

## The gong

So far it went drop by drop: one cancellation, one hop. Then, in the evening, the gong rings and everything happens at once. This is the moment when the *chart* is made, the list that says who sleeps where.

![Inspector Toucan next to a big clock: chart time, 10 hours before](images/chart-time.jpg "The moment when the big jump happens.")

The first chart used to be made about four hours before departure, which was wonderful for people who live next to the station and terrible for everybody else. In 2025 the time was moved, twice. [Since December 2025](https://www.dtnext.in/amp/story/news/tamilnadu/railways-to-release-reservation-charts-10-hours-before-train-departure) this is the plan:

| Your train leaves | The first chart is made |
| --- | --- |
| Between 5:01 am and 2 pm | By 8 pm on the evening before |
| At any other time | About 10 hours before departure |

And why is this moment so much better than an ordinary cancellation? Because of the quotas. On every train some beds are kept for certain groups, for example for people who book at the last minute, or for older passengers. Not all of them are used. When the chart is made, the beds that are left over go to the people in the line, all in one go.

![Quota baskets hang above the line of name tags: Mimi, Olly, Tara, Suki](images/quota.jpg "Beds that were kept aside and that nobody took.")

For the computer that's a different kind of work. A cancellation is a small job that has to be done now. The chart is one big job for the whole list, done at a fixed time. It has a name: *batch job*.

![Batch job: one run gives Mimi and Olly a bed and moves everybody else forward](images/batch-job.jpg "One job, and the whole list is new.")

You will find the two side by side in almost every large system. Your bank shows a payment immediately, but the banks settle among themselves in batches, a few times a day. ([We told that story with a kite](/blog/upi-paid-but-no-money-moved).) If you do everything immediately, you never get the overview you need for a fair distribution. If you do everything in one batch, people have to wait. So you do both.

Mimi and Olly get beds. Suki lands on RAC 2.

## Half an hour before departure

There is a second chart, about [half an hour before the train leaves](https://theprint.in/india/now-reservation-charts-at-9-pm-for-next-day-5-am-2-pm-trains-8-hours-in-advance-for-others/2677685). It catches what has changed since the first one.

![A board on the platform says: second chart, 0. Suki looks sad.](images/second-chart.jpg "Not tonight.")

Tonight that's nothing at all. Nobody has cancelled, and Suki has to get in and squeeze herself next to Mr. Tusk. Most people think that this is the end of the story. The chart is final, the doors close, the train moves.

## The bed that stays empty

But a chart only knows who has *paid*. It doesn't know who is *there*. Somebody is stuck in traffic. Somebody overslept. Somebody has got on the wrong train. That is something only a person can find out, by walking through the coach.

![The inspector's tablet: bed 12 empty, bed 30 empty](images/who-is-here.jpg "The chart says who should be here. The inspector sees who is.")

The ticket inspector has the list on a small device that is connected with the ticket system. If somebody hasn't turned up, the bed is marked as empty, and it can be given away again.

And to whom? You know the answer. To the first in the line. Bed 12 goes to RAC 1. Bed 30 goes to Suki.

![Suki cheers on bed number 30](images/suki-gets-it.jpg "Shortly after midnight.")

Let's add up how she did it, because the numbers are quite pretty:

| What happened | Beds | Suki |
| --- | --- | --- |
| At the start | | RAC 7 |
| The red panda cancels | 1 | RAC 6 |
| Two more cancel | 2 | RAC 4 |
| The chart releases quota beds | 2 | RAC 2 |
| The second chart | 0 | RAC 2 |
| Two people didn't turn up | 2 | A bed |

She was seventh, and seven beds became free. There's no magic in a queue. Your number is the number of beds that have to become free, and the only interesting question is how many chances there are.

And Mr. Tusk? He has the hammock to himself now. So in the end two passengers are happy about one empty bed.

![Suki sleeps in a real bed, and Mr. Tusk has the hammock below to himself](images/midnight.jpg "Everybody has a place. One of them snores.")

## What you can do with this

You can't speed up the line. But you can look at the right moment.

- **Before the chart**, every check shows you single cancellations. That's slow, so there is no need to look every ten minutes.
- **After the first chart** is when the number makes its biggest jump. This is the check that counts.
- **After departure**, stay where the inspector can find you. If you're still on RAC, it's a good idea to ask politely whether any beds have stayed empty.
- **If you can't travel, cancel.** Somebody on that list moves up because of you.

One honest word: some nights nobody cancels, and you arrive with a stiff neck and a new friend.

## It may not stay like this

RAC is being discussed right now. In February 2026 a committee of the Indian parliament found that it isn't justified to charge the full fare for half a berth. In November 2026 the news agency PTI reported that [some senior railway officials think RAC has had its day](https://www.dtnext.in/news/national/train-rac-facility-has-outlived-its-utility-in-era-of-digital-ticket-checking-railway-officials): with the connected devices of the inspectors, an empty bed can be sold again at the next station anyway. Other reports mention a [partial refund](https://www.freepressjournal.in/business/indian-railways-may-change-rac-ticket-rules-passengers-could-get-partial-fare-refund-soon). When I wrote this, at the end of December 2026, nothing had been decided.

![Inspector Toucan next to a board: chart rule](images/rules.jpg "Rules change. The chart for your train is what counts.")

So before you travel, have a look at the official site, not at a cartoon with a sloth. The times in this article are the ones that were in force when I wrote it.

The queue will survive in any case. It's in the printer in your office, in the call centre that plays you music, and in the kitchen that cooks your order.

What's the highest RAC number you've ever seen get a bed? Tell us in the comments. Suki's seven can surely be beaten.
