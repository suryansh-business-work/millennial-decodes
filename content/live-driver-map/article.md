Zip is a bee with a small brown bag, and right now Zip is doing nothing at all. He sits on a flower and waits for the next ride. One bee, not moving.

The map in the app says there are ten bees on that flower. So nine riders have walked over, and they are now looking at an empty street, tapping on their phones, waiting for somebody who doesn't exist.

I like this bug because nobody made a stupid mistake. Every single part does what it was told to do. And once you have fixed it, together with its twin, you have designed most of the live map in a ride app.

![Zip the bee next to a sign that says ten bees, with nine pale copies of him in the background](images/ten-bees.jpg "One bee on the flower, ten on the map.")

## Why not simply count them?

You open the app and it wants to show how many cars are around you. The honest way to find out: take the list of all drivers in the city, work out the distance to each of them, and keep the ones that are close.

For you alone that is no problem. Now a concert ends, or a cricket match, or it starts to rain at six in the evening. Let's say the city has 10,000 drivers and 5,000 people open the app in the same few seconds. That is 50 million distances. And while you are still calculating, the drivers move, so you can throw the result away and start again.

![Queen Mella tries to count flying bees, the sign next to her shows three question marks](images/counting.jpg "By the time you have counted them, they are somewhere else.")

The work grows with drivers times riders. Whenever you see a "times" like that, look for something you can prepare in advance.

## Cut the map into cells

So the map gets a grid. Every place in the city belongs to exactly one cell, and you can work out which one from the latitude and longitude alone, without looking anything up.

Each cell has one number: how many drivers are in here at the moment.

![A honeycomb seen from above, every cell carries a number](images/cells.jpg "One cell, one number.")

Drivers' phones send their position every few seconds. When Zip flies from one cell into the next, two small things happen: the old cell gets a minus one, the new cell gets a plus one. That's it. Nothing else in the city has to change.

And the riders? They no longer count anything. The app works out which cell you are standing in and reads the number that is already there. It makes no difference whether 10 or 10,000 people ask, because reading a number is about the cheapest thing a computer can do.

![A phone reads the number eight directly from a cell](images/read-a-number.jpg "Nobody counts any more. The app just reads.")

The numbers live in memory, in something like Redis. They change all the time, and if one gets lost it is correct again a few seconds later, so there is no point in writing them carefully to a disk. (If you want to know why the menu and the payment of the same app are stored in completely different places, that is the story of [the pizza order with six databases](/blog/one-pizza-order-six-databases).)

## Bug one: the bee that sits still

Here is the first version, the way most of us would write it:

```js
// A driver has sent a new position
const cell = cellOf(lat, lng);
await redis.incr(`count:${cell}`);
```

Now Zip lands on his flower and takes a break. His phone doesn't take a break. It sends a position every few seconds, always the same one, and each of them says plus one.

Ten updates later Zip has become ten bees.

![The counter next to Zip has gone up to ten bees](images/ten-plus-ones.jpg "Ten updates, ten times plus one.")

The code confuses two things: *I am here* and *I have just arrived*. Only the second one should change a counter. So we have to remember where Zip was the last time:

```js
const cell = cellOf(lat, lng);
const last = await redis.get(`driver:${id}:cell`);

if (cell !== last) {
  if (last) await redis.decr(`count:${last}`);
  await redis.incr(`count:${cell}`);
  await redis.set(`driver:${id}:cell`, cell);
}
```

Same cell as before? Then do nothing.

![Two signs, cell 7 last time and cell 7 now, with an equals sign between them](images/same-cell.jpg "Same cell, so nothing changes.")

If you are preparing for an interview, stop at this point and mention one more thing yourself. Between the `get` and the `set` there is a tiny gap. If two updates from the same phone arrive at the same time, both can read the old cell and both can count. So in a real system these steps run as one unit, for example in a small Lua script inside Redis.

## Bug two: the ghost

Bumble flies into a cave. No signal. His last update said cell 12, so cell 12 has counted him, and now nothing more is coming. No goodbye, no minus one. In a city this is a tunnel, an underground car park, an empty battery, or a driver who has closed the app and gone home for dinner.

The map still shows him. A ghost.

![A see-through bee says: still here, right?](images/ghost-bee.jpg "Gone, but still counted.")

You can't fix this by waiting for a message, because the message that never comes *is* the problem. You have to turn it around: a driver only counts as long as they keep reporting. Every update starts a timer again, say 30 seconds. If it runs out, the driver is removed.

![The timer has reached zero and the cell shows zero](images/ttl.jpg "No update for 30 seconds, so he is taken off the map.")

This is called TTL, *time to live*. Redis has it built in: with [EXPIRE](https://redis.io/docs/latest/commands/expire/) you give a key a lifetime, and when the time is over the key is deleted. The 30 seconds are my example, not a rule. Too short, and drivers vanish at every traffic light with bad reception. Too long, and riders walk towards ghosts.

### The part that doesn't fit into a reel

Look at the code above again. If Bumble's own key expires, does the counter of cell 12 go down?

No. The key is gone, and nobody told the counter. Now you have a ghost that you can't even find any more.

There is a neat way out, and it repairs both bugs at once. Don't store a number per cell. Store a *list of who is there*, each with the time of the last update. In Redis that is a sorted set:

```js
const now = Math.floor(Date.now() / 1000);

if (last && last !== cell) await redis.zRem(`cell:${last}`, id);
await redis.zAdd(`cell:${cell}`, { score: now, value: id });

// How many drivers have reported here in the last 30 seconds?
const drivers = await redis.zCount(`cell:${cell}`, now - 30, '+inf');
```

Zip can report as often as he likes: a set contains him once, and only the time changes. Bumble stops reporting, and after 30 seconds he is too old to be counted. Old entries can be swept out now and then, there is no hurry. It takes more memory than a single number, but for a few thousand drivers that is nothing.

## Why a honeycomb and not squares?

Squares would work. They are what everybody draws first, and they have one annoying feature.

Stand in the middle of a square and look at your neighbours. The four at the sides are one step away. The four at the corners are about 1.4 steps away. So "the cells around me" means two different distances, and you have to deal with that everywhere.

![In a grid of squares, the corner neighbours are 1.4 away and the others 1](images/squares.jpg "Squares: two kinds of neighbours.")

With hexagons all six neighbours are equally far away. One ring around you looks almost like a circle, and a circle is what you want when you ask "who is close?".

![In a honeycomb, all six neighbours are the same distance away](images/honeycomb.jpg "Hexagons: six neighbours, one distance.")

This isn't just a nice drawing. Uber built its own hexagon grid called H3 and gave it away as open source, and [its documentation makes exactly this argument](https://h3geo.org/docs/highlights/aggregation/). You can choose how fine the grid is. [According to the table](https://h3geo.org/docs/core-library/restable/), a cell of level 8 covers about 0.74 square kilometres on average, one of level 9 about 0.1.

A small fact for your next quiz night: you can't cover a ball with hexagons alone. That is why there are always exactly twelve pentagons somewhere in the H3 grid. A football has the same problem and the same solution.

## Finding your ride

Now the search is short:

1. Look into your own cell.
2. Nobody there? Look at the ring of six around it.
3. Still nobody? One ring further.

![A rider in the middle cell checks the six cells around it, one of them has a bee](images/ring.jpg "First your own cell, then the ring around it.")

You go from 10,000 drivers to maybe a dozen. Only for those dozen does the app do the expensive part and ask how long the drive really takes, with one-way streets and the river in between. A car can be 200 metres away and still need nine minutes because it is on the other side of the railway line.

The same cells answer another question: many people looking and few cars in this cell? That is when prices go up. Uber [wrote in 2018](https://www.uber.com/us/en/blog/h3/) that it calculates surge pricing by measuring supply and demand in hexagons. So if the price is lower two streets away, you may simply have walked into the next cell.

## If one server is not enough

Cells have a pleasant side effect: they are easy to share out. The cells of Mumbai go to one server, those of Delhi to another. A driver in Pune will never matter to a rider in Kolkata, so the servers hardly need to talk to each other.

And if ten thousand updates arrive in one go when the stadium empties, they first go into a queue. The map may then be two seconds behind. For a moving dot nobody will notice.

## What stays

Zip is counted once now, and he is a little disappointed about it.

What I take from this has little to do with maps. Counting is easy as long as everything goes well. The interesting questions are always the same two: what happens if I hear the same thing twice, and what happens if I hear nothing at all? You can ask them about a "like" button, a warehouse, or the number of people who are online in a chat.

Which of the two bugs did you spot first? Be honest, I'd like to know in the comments.
