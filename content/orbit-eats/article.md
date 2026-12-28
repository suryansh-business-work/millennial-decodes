Somebody walks into a system design interview and gets asked to design a food delivery app. They say one MySQL database can run all of it. They do not get the job. The next person says a single order needs six databases, and gets hired.

I made a two-minute reel about that scene, and the comments it invites are easy to guess. *One database is fine! Six is over-engineering!* I agree with half of that, which is why this article exists. The reel shows you which six databases and what each one does. What it had no time for is the part that matters more at work: what each choice costs you, and when you should ignore all of this and stay with one.

So let's order a pizza. Slowly, this time, with the lid off.

![Six databases lined up on a kitchen counter: Redis, Elastic, MongoDB, Postgres, Cassandra and a vector database](images/six-databases.jpg "One order touches all of these. Whether your app needs all of them is another question.")

## The whole order on one page

Here is the trip we are about to take. If you only have a minute, this table is the article.

| What you do in the app | What that job needs | A good fit |
| --- | --- | --- |
| Log in with a one-time code | Very fast, forgets by itself | Redis |
| Search, with a typo | The closest match, not the exact one | Elasticsearch |
| Browse the menu | Every item has different details | MongoDB |
| Pay | All of it or none of it | Postgres, or MySQL |
| Watch the courier move | A flood of tiny writes | Cassandra |
| Get tempted by garlic bread | Similar meaning, not equal text | A vector database |

Read the middle column again. That is the real lesson. Nobody picks a database because its logo looks good on a slide. You look at the job, you write down what it needs, and the choice almost makes itself.

## Logging in: a code that should disappear

It is late, you are hungry, and you type your phone number. A six-digit code arrives. The app now has to remember that code for five minutes, compare it with what you type, and then forget it forever.

Think about how odd that is for a database. We usually ask a database to keep things. Here we want the opposite.

Redis is very good at this. It keeps data in memory instead of reading it from disk, so answers normally come back in well under a millisecond. And it lets you put an expiry time on the data as you save it:

```bash
SET otp:+15550100 482913 EX 300
```

`EX 300` means: throw this away after 300 seconds. You don't write a cleanup job, and you don't get a table full of dead codes that somebody has to delete at night. The [Redis docs for SET](https://redis.io/docs/latest/commands/set/) list the other options.

![A smiling Redis jar holding a login code, next to a green alien waiting to log in](images/redis.jpg "Redis keeps the code in memory and drops it after five minutes.")

There is a second small job hiding here. Six digits means a million possible codes, and a script can try a lot of them in five minutes. So you also want a counter: how many times did somebody guess for this number? Redis can count and expire in the same breath, which is why login limits so often live right next to the login codes.

**What it costs you.** Memory is far more expensive than disk, so you cannot keep everything there. And data that lives in memory needs extra care to survive a crash. For a login code, who cares: the person asks for a new one. For your order history, you would care a lot. Keep things in Redis that you can afford to lose.

## Searching: you can't spell pepperoni at midnight

Nobody can. You type "peperoni piza" and hit search.

A normal SQL query compares text letter by letter:

```sql
SELECT * FROM dishes WHERE name = 'peperoni piza';
```

It finds nothing. The database isn't broken. You asked for an exact match, there is none, and it told you so. The trouble is that a hungry person reads "no results" as "they don't have pizza", and opens another app.

![The search box says "peperoni piza" with a typo label, and MySQL looks for an exact match](images/typo.jpg "An exact comparison has no idea that you are one letter away.")

A search engine such as Elasticsearch prepares for this moment in advance. It cuts every dish name into words and builds an index from each word to the dishes that contain it, a bit like the index at the back of a cookbook. When you search, it can also accept words that are a letter or two away from what you typed. That setting is called `fuzziness`:

```json
{
  "query": {
    "match": {
      "name": { "query": "peperoni piza", "fuzziness": "AUTO" }
    }
  }
}
```

With `AUTO`, very short words have to match exactly, words of three to five letters may be off by one letter, and longer words by two. "Piza" is one letter short, "peperoni" is one letter short, and your pepperoni pizza is back on the screen.

**What it costs you.** The search index is a copy. The restaurant saves a new dish in the main database first, and the copy hears about it a moment later. Most of the time nobody notices. But now you own two versions of the truth, plus the machinery that keeps them in step, and one day that machinery will fall behind. Somebody has to notice when it does.

## The menu: a pizza is not a cake

A pizza has a crust. A birthday cake has a message on top. A cola has a size. Try to put all three in one table with a column for every possible detail, and most of the cells stay empty. Add sushi, and you are adding columns again.

![A counter with a pizza, a cake and a cola, each with its own label: crust, message, size](images/menu.jpg "Three items, three different questions to ask the customer.")

A document database keeps each item as its own little JSON document, with only the fields that item has:

```json
{ "name": "Pepperoni pizza", "price": 18, "crust": ["thin", "pan"] }
{ "name": "Birthday cake", "price": 32, "message": { "maxLength": 40 } }
{ "name": "Cola", "price": 3, "sizes": ["330 ml", "500 ml"] }
```

That fits how a menu gets used, too. The app opens a restaurant, loads its items, and draws them. It rarely needs to join a cola with anything.

**What it costs you.** Freedom in the shape of your data moves the work into your code. If one restaurant writes `price` and another writes `Price`, the database will happily store both, and your app will show a free pizza. MongoDB can enforce rules with [schema validation](https://www.mongodb.com/docs/manual/core/schema-validation/), and I would turn it on from the first day.

Also worth knowing before you add a whole new system: Postgres has a column type called `JSONB` that stores documents like these. If you already run Postgres, try that first.

## Paying: the one place where "almost" is not allowed

You tap Pay. Eighteen dollars. In that moment three things have to be written down: the payment, the order, and a note that the restaurant must be told.

Now imagine the server crashes after the first one. Your money is gone, and no kitchen knows you exist. You will remember that app, and not kindly.

![Postgres next to three notes: payment paid, order one pizza, message new order](images/payment.jpg "Three notes, one decision: all of them are saved, or none.")

This is what a transaction is for:

```sql
BEGIN;
INSERT INTO payments (order_id, amount) VALUES (981, 18.00);
INSERT INTO orders (id, status) VALUES (981, 'paid');
INSERT INTO outbox (topic, order_id) VALUES ('restaurant.new_order', 981);
COMMIT;
```

Until `COMMIT`, nothing counts. If the server dies on line three, the database behaves as if lines one and two never happened. The [Postgres tutorial on transactions](https://www.postgresql.org/docs/current/tutorial-transactions.html) explains it with a bank transfer, and it is worth the five minutes.

The third row looks strange the first time you see it. Why save a message in a table instead of just sending it? Because sending it leaves the database, and the database cannot take back something that has left the building. So the app writes the message down in the same transaction, and a separate worker reads that table and does the sending. It is called the [transactional outbox](https://microservices.io/patterns/data/transactional-outbox.html), and once you know it, you start seeing places that need it everywhere.

One more thing, and the reel says it as well: MySQL does this too. Its default engine, InnoDB, has full transactions. On this step the rejected candidate was completely right.

**What it costs you.** Not much, at normal size. A single Postgres server can carry a business for years. It gets hard when one machine is no longer enough for all the writes, because promises like "all or nothing" are much easier to keep in one place than across many.

## Watching the dot on the map

This is my favourite part of any delivery app, and the most brutal one for a database. A little dot moves towards your house. Behind it, a phone in the courier's pocket reports its position every few seconds.

One courier is nothing. So let's do the sum with a made-up but reasonable number, a hundred thousand couriers who each report every five seconds:

```text
100,000 couriers / 5 seconds = 20,000 writes per second
```

Every second. Through dinner, on a rainy Saturday.

![Cassandra next to a globe covered in thousands of dots, with the words "every 5 seconds"](images/couriers.jpg "Every dot is a phone that reports its position every few seconds.")

Cassandra was built for floods like this. It spreads rows over many servers, so when you need more writes per second, you add servers. A normal write also doesn't go looking for the old row first. It gets added to a log and to a table in memory, and lands on disk later, in batches. Appending is cheap. Looking things up is what takes time.

**What it costs you.** You have to know your questions in advance. Ask "where was courier 42 in the last hour?" of a table designed for exactly that, and you get an answer at once. Ask something nobody planned for, such as "which couriers passed this street in May?", and you are in for a bad afternoon. There are no joins to save you.

In practice many teams split this job once more: the latest position goes to Redis, because the map only needs the newest dot, and the full trail goes to something like Cassandra for later.

## Garlic bread, and how the app knew

The next evening the app suggests garlic bread. You never searched for garlic bread. You never typed the word. And now you want garlic bread.

No mind reading involved. Every dish has been turned into a long list of numbers, called an embedding. A machine learning model writes those lists, and it does so in a way that similar dishes end up with similar numbers. To find a suggestion, the app takes the numbers of your pizza and asks: which other lists are close to this one? Garlic bread is close. A mango smoothie is far away.

![A vector database next to three columns of numbers above a pizza, garlic bread and a cake](images/vectors.jpg "Pizza and garlic bread get almost the same numbers. The cake does not.")

You could compare the pizza with every dish one by one. With a few thousand dishes that is fine. With many millions it is slow, so vector databases keep an index that jumps to the right neighbourhood and looks around there.

**What it costs you.** The answer is "very close", not "guaranteed closest". For garlic bread that is perfect. For anything where being slightly wrong is expensive, it isn't. And once more, you may already own the tool: [pgvector](https://github.com/pgvector/pgvector) adds this kind of search to Postgres.

## So who should have got the job?

Honestly? I would have asked both of them one more question.

To the first candidate: *what breaks first, and how will you notice?* "One MySQL database" is a good answer when it comes with a plan. Login codes in a table with an expiry column, a simple text index for search, menus in JSON columns. That app can launch next month. It can probably feed a whole city.

To the second candidate: *who gets up at three in the morning?* Six databases means six systems to install, update, back up, monitor and repair. It means six ways for the data to disagree. If you can't name the pain that each one removes, you are paying all that for nothing.

![Bolt the robot and MySQL smiling under a sign that says "small app"](images/small-app.jpg "For a small app, one database is plenty. MySQL was never the mistake.")

Here is how I would put it to a friend who is starting out:

- **Building the first version?** Use one database. Postgres or MySQL will do logins, menus, basic search and payments for longer than you think.
- **Something hurts?** Move that one job out, and only that one. For many apps the first to go is a cache, or search.
- **Millions of orders a day?** Now the split earns its keep, because the map can melt down without taking the payments with it.

The mistake in the reel was never MySQL. It was using one tool for every job at a size where that no longer works. The opposite mistake, six tools at a size where one would do, is just as real, and I think it is more common.

If you ever sit in that interview, don't recite six names. Say one sentence for each job: what it needs, what fits, and what you give up. That last bit is what people remember.

Fancy another everyday thing with a surprising amount going on inside? Read [why the FASTag gate opens before you have paid](/blog/why-fastag-gate-opens-before-you-pay). It is the same way of thinking, applied to a toll plaza with a very slow bank.
