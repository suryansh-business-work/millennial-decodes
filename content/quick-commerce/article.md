A blanket has just landed at Luna's door. She tapped the button eight minutes ago.

![Dot the ant hands a rolled green blanket to Luna the ladybird, who says: Eight minutes?!](images/blanket.jpg "It's midnight, it's cold, and there's a blanket.")

It feels like magic, or like somebody driving much too fast. But if you look closely, those eight minutes were the easy part. This delivery didn't start when she tapped. It started last week.

So let's run the clock backwards, from the doorstep to the moment when it really began. We're in an ant colony, because ants have been doing this for a while: keep things close to where they're needed, and always know the way.

![A clock on the wall runs backwards, and the blanket goes back to Dot](images/rewind.jpg "Rewinding. Please hold on to your blanket.")

## Two minutes before: a very short run

Dot is running. But look where she came from. Just around the corner.

![Dot runs past the neighbours with the blanket under her arm](images/running.jpg "The whole journey, more or less.")

Around the corner there's a *dark store*. It looks like a shop with the shutters down, and there are no customers in it. It only packs online orders.

![Dark store: a store that only packs orders](images/dark-store.jpg "The moth would like to come in. The moth can't come in.")

Your city probably has more of them than you think. Blinkit alone had [2,027 at the end of 2025](https://www.businesstoday.in/amp/magazine/deep-dive/story/quick-commerce-firms-go-big-on-dark-stores-517751-2026-02-24), and Swiggy's Instamart had 1,136 in 131 cities. That's the first half of the secret, and there's nothing clever about it. If something has to arrive in minutes, it already has to be close. No app can shorten a road.

## Five minutes before: nobody searches

Inside the store, things go quickly, and not because anybody is rushing.

![Shelves with labels A1, B2, C3 and neatly sorted goods](images/shelves.jpg "Pillows A2. Wellies A3. Order is a kind of speed.")

Every item has a fixed spot with a label. The blanket is in B3. It was in B3 yesterday. The app shows the picker which shelf to go to, and in which order if there are several items, so that nobody walks the same aisle twice.

![The app says blanket, B3, and shows the way along the floor](images/shows-the-way.jpg "No thinking required. It's midnight, after all.")

When reporters from [Business Today](https://www.businesstoday.in/amp/magazine/deep-dive/story/how-dark-stores-are-powering-growth-of-quick-commerce-players-374569-2023-03-23) watched this at one Indian company in 2023, an order was packed within about two minutes. The rider was usually already waiting nearby.

Think of how you look for scissors at home. Most of the time goes into *where are they*, not into the cutting. A dark store has simply got rid of that question.

## A few seconds after the tap: her name on it

One step further back. There were six blankets on the shelf. When Luna's order came in, one of them got a label with her name.

![Six blankets in stock. One has a padlock and a label that says Luna](images/name-tag.jpg "Still on the shelf, but already taken.")

The blanket hasn't moved. Nobody has touched it. But for the computer it's gone, and everybody else now sees five. This is a *reservation*. Without it, somebody else could buy the same blanket while Dot is still on her way to the shelf, and one of the two would get an apology instead.

If the payment fails or takes too long, the label comes off again and there are six. You know this from train tickets, where a seat is held for you while you type in your card number.

## One second after the tap: which store?

Now it gets interesting. There are two stores near Luna. Which one should send it?

![Luna's home beside a stream, one store on her side and one on the other](images/which-store.jpg "Red looks closer. Red is a trap.")

The red one is closer. You can see it from her window. But there's a stream in between, and the bridge is a long way down.

![The direct way across the stream is crossed out](images/stream.jpg "Dot can do many things. She can't do this.")

You'll know this from any Indian city: a railway line, a flyover, a divider with no gap for a kilometre. On the map it's three hundred metres. On a scooter it's a quarter of an hour. Distance as the crow flies is good for crows.

So every store gets a line drawn around the homes it can really reach in time. That's called a *geofence*. It isn't a neat circle. It bends and has dents, because roads do.

![A green line around the homes that the yellow store can reach, and a red one around the other store's area](images/geofence.jpg "Not pretty. Correct.")

Luna is inside the green line. So the yellow store sends it, although it's further away.

## Hundreds of lines, one second

A big city may have hundreds of these lines. Checking whether a point is inside a crooked line isn't hard, but it's real work for each one. And there are thousands of people opening the app at the same time.

So the map gets cut into squares beforehand.

![A map cut into squares, with stores spread all over it](images/squares.jpg "All the stores in town. Far too many.")

For each square you write down once which stores might reach it. When Luna taps, the computer first asks: which square is she in? That's a very quick calculation. And in her square there are only three stores to look at.

![Luna's square, with only three stores close enough to matter](images/three-stores.jpg "Three. We can manage three.")

Only for those three is the exact line checked. This trick is called a *spatial index*, and you'll find it in every serious map database. PostGIS, for example, keeps [a simple box around each shape](https://postgis.net/docs/using_postgis_dbmanagement.html) and uses those boxes to throw out nearly everything, before it does the exact check on the few that are left.

First roughly, then exactly. It's how you find a friend at a railway station too: first the right platform, then the face. How exactly each delivery company does it, they mostly don't publish. But some version of this is needed by all of them. We looked at the same idea from the other side, with [cars on a moving map](/blog/ride-app-live-driver-map).

## Last week: Granny does her sums

And now the real trick. We go back a whole week.

![Granny Mite sits at her abacus and studies old orders](images/granny.jpg "Head of forecasting. Does not take questions.")

Granny Mite has an abacus and a good memory. She looks at what this neighbourhood has bought before, on which day, at what time. And she looks at the weather. It's going to be cold on Thursday? Then they'll want blankets.

So the blankets move. From the big store far away to the small one around the corner, on an ordinary lorry, at an ordinary speed, days before anybody wants one. And a few extra, in case she's wrong.

![The near store with a pile of blankets, some of them marked safety stock](images/safety-stock.jpg "The extra ones are for Granny's bad days.")

Those extra ones are called *safety stock*, and finding the right number is a small art. Too few, and the shelf is empty on the coldest night of the year. Too many, and they take up the space of something else. With a blanket that's annoying. With strawberries it's a smell.

![The long trip from the big store happened last week, and only the last bit is left for today](images/long-trip.jpg "The long way was done before she knew she was cold.")

That's the answer to the riddle. The long journey wasn't made faster. It was made *earlier*.

| When | What happens | How long |
|---|---|---|
| Last week | Guess the demand, move the stock | Days, without any hurry |
| Beforehand | Draw the lines, cut the map | Once, then now and then |
| At the tap | Find the store, reserve the blanket | About a second |
| After that | Pick and pack | A few minutes |
| At the end | A short ride | The rest |

## One blanket, two taps

One thing can still go wrong. There's one blanket left, and two neighbours tap in the same second.

![Two neighbours, one blanket, and both see: 1 left](images/two-taps.jpg "Both are right. For now.")

If the computer first *looks* whether there's one left, and *then* takes it, there's a small gap in between. Both could look, both see one, both take it. And then the shelf says minus one.

The solution is not to leave a gap. Checking and taking become one single step that can't be interrupted.

![The first tap gets the blanket, the second is still waiting its turn](images/first-tap.jpg "Only one at a time through the narrow bit.")

In a database you can write it as one sentence: *take one away, but only if there's at least one left.* The second tap has to wait for a tiny moment. Then the condition is [checked again with the new number](https://www.postgresql.org/docs/current/transaction-iso.html), which is zero, and it goes away empty-handed.

![The other neighbour sees: sold out](images/sold-out.jpg "A sad moth. But an honest shelf.")

It isn't nice for the moth. But "sold out" straight away is a lot better than "sorry, we made a mistake" an hour later.

## About those minutes

One more thing, because there are people in this story who aren't ants. In January 2026 India's labour ministry asked the delivery companies to stop advertising with ten minutes, out of concern for the riders, and [Blinkit dropped the promise](https://www.deccanherald.com/india/blinkit-drops-10-minute-delivery-claim-after-labour-ministry-intervention-over-gig-worker-safety-3860810). The head of Blinkit's parent company has argued that the speed comes from having stores close by, not from fast driving. If you've read this far, you know there's something to that. It's also true that whoever is on the scooter has to deal with the traffic, the rain and the clock, and not the spreadsheet. If it takes twelve minutes, that's still rather good for a blanket.

## The next night

The next night Luna wants a pillow. It's already lying around the corner, in A2.

Granny had guessed.

If you'd like to see what else happens behind a single order, have a look at [the pizza that needs six databases](/blog/one-pizza-order-six-databases).

What do you order at midnight? Tell us in the comments. Granny is taking notes.
