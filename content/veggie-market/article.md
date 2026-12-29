Pea has just bought eight tomatoes. It took one second. They came from two different sellers, and she'll never meet either of them.

![Pea throws her arms up as tomatoes fly from two sellers with paper bags on their heads](images/eight-tomatoes.jpg "Eight tomatoes, two sellers, one second.")

Now swap the tomatoes for shares, small pieces of a company. That's the stock market. When you tap Buy in an app, somebody out there is selling at the same moment, and you have no idea who it is.

![Pea stands next to a card that reads 1 share of a company](images/one-share.jpg "Same market, different goods.")

So who's hiding under the paper bags? And who decides which seller you get? Let's follow Pea's order from her thumb to her basket.

![Pea peeks over the counter between two sellers with bags on their heads](images/bags.jpg "Both have something to sell. Neither will say who they are.")

*This is about how the machinery works. It's education, not investment advice.*

## One tap, or was it three?

Pea opens her app, picks tomatoes and types two things: how many, and the most she's willing to pay. **Eight tomatoes, up to ₹41 each.** In the real market that's called a limit order.

![A phone shows an order for 8 tomatoes, up to 41 rupees, with a Buy button](images/one-tap.jpg "How many, and the most she'll pay. That's the whole order.")

She's so excited that she taps Buy three times.

![Pea taps the Buy button again and again, and order slips fly out of the phone](images/three-taps.jpg "Tap, tap, tap. Is that eight tomatoes or twenty-four?")

This happens all the time, and not only to excited vegetables. The network is slow, nothing seems to happen, so you tap again. Without protection, Pea would now own twenty-four tomatoes.

A careful app gives the order a number **before** it sends it. All three taps carry the same number. The first one is accepted, and the others get the answer "I already have this one".

![Three order slips with the same key, under the label Idempotency key](images/one-order.jpg "Three slips, one key, one order.")

Engineers call that number an **idempotency key**. It's the same trick that stops you from [paying twice](/blog/upi-payment-failed-money-deducted) when a payment hangs.

## The locked jar

The order lands at Pea's **broker**. That's the company behind the app, because ordinary people can't walk into the exchange on their own.

The broker first does a sum. Eight tomatoes at ₹41 or less can cost ₹328 at most. So ₹328 goes into a jar, and the jar gets a lock.

![A broker's shop with a locked jar of coins and the sum 8 times 41 rupees, 328 rupees](images/locked.jpg "The money is still Pea's. She just can't spend it on something else now.")

Nothing has been paid yet. The money is only blocked, so that Pea can't promise the same coins to two sellers.

In India you can even leave that jar at your own bank. Since 2024 there has been a way to [block the money through UPI](https://www.npci.org.in/PDF/npci/press-releases/2023/NPCI-Press-Release-UPI-for-Secondary-Market.pdf) in your bank account, and it only leaves when a trade really happens. Until then it stays with you.

The broker checks a few more things as well, such as whether the price is within the limits that are allowed for that day. If all is fine, the order goes out.

## A private road

It doesn't travel over the open internet like a cat video. Brokers have their own lines to the exchange, reserved for this traffic.

![A small cart with Pea's order rolls up to a building with the sign Exchange](images/private-road.jpg "No traffic jam, no strangers on the road.")

The reason is simple. Prices change many times in a second, and an order that gets stuck in traffic may arrive in a different market from the one it left for.

## Two lists on a wall

Inside the exchange there's no shouting crowd. There are two lists, and together they are called the **order book**.

![Two boards show buyers at 41, 39 and 38 rupees and sellers at 40, 40 and 42 rupees](images/sorted.jpg "Buyers on the left, sellers on the right, best offers on top.")

On one side are the buyers, with the one who offers the most on top. On the other side are the sellers, with the cheapest on top. Pea's ₹41 is the highest offer, so she stands first in her line.

| Buyers want | Up to | | Sellers offer | For |
|---|---|---|---|---|
| 8 (Pea) | ₹41 | | 3 | ₹40 |
| 4 | ₹39 | | 6 | ₹40 |
| 10 | ₹38 | | 5 | ₹42 |

You can see at a glance if there's a deal. If the best buyer offers at least as much as the best seller wants, they can trade. Here ₹41 meets ₹40, so yes.

Look at the second row, by the way. The buyer who only offers ₹39 has to wait. Nobody sells that low right now. The gap between the best price on each side is called the **spread**, and in a busy market it's tiny.

## Judge Pumpkin decides

Somebody has to bring the two lists together. In the market that's Judge Pumpkin. In the exchange it's a program called the **matching engine**.

![Judge Pumpkin wears a white wig and holds a small hammer](images/judge.jpg "Very strict, very fast and never impressed by anyone.")

The first seller wants ₹42. Pea pays ₹41 at most. "Too expensive. Next!"

![Judge Pumpkin looks at a crate of tomatoes with a price of 42 rupees](images/too-expensive.jpg "One rupee too much is still too much.")

Then it gets interesting. Two sellers ask for the same ₹40. One has three tomatoes, the other has six, and the second one is a lot louder about it.

![Two sellers with bags on their heads offer 3 and 6 tomatoes for 40 rupees each](images/two-sellers.jpg "Same price. So who gets to sell?")

Does the bigger offer win? The louder one? Neither. The one with three tomatoes **came first**, so that one sells first.

![Labels show which seller came first and second, under the title Price-time priority](images/first-come.jpg "Best price first. At the same price, whoever came first.")

This rule is called **price-time priority**, and there are only two steps to it:

1. The better price goes first.
2. At the same price, the earlier order goes first.

It isn't only a market in a cartoon that works like this. India's National Stock Exchange describes [exactly this order](https://www.nseindia.com/static/products-services/equity-market-trading-system) on its website. Every order gets a unique number and a time stamp, so there's nothing to argue about.

It's fair in a very plain way. The engine doesn't care if you're a huge fund or a pea. Your size doesn't move you up the queue. Only a better price or an earlier time does.

So Pea gets three tomatoes from the first seller and five from the second. Eight in total. Sold!

![Judge Pumpkin laughs as the basket fills up and the counter shows 7](images/sold.jpg "Three from one seller, five from the other. The last one is on its way.")

## Eight rupees come back

Pea was ready to pay ₹41. The tomatoes were on offer for ₹40. Which price counts?

The one that was already waiting in the list. The NSE says it in one line: orders are always matched at the price of the order that was there first. So Pea pays 8 × ₹40 = **₹320**, and the other ₹8 in the jar are free again.

![A board reads Pays 40 rupees above Pea and her locked jar](images/pays-forty.jpg "She offered 41 and pays 40. The limit is the most she'll pay, not the price.")

That's worth remembering about a limit. It's a ceiling. It never makes you pay more than the market asks.

And the names? Pea sees a price and a number of tomatoes. The sellers see the same. Neither side is told who the other one is.

![A fence stands between Pea and the two sellers, with signs that read Buyer and Seller and question marks](images/no-names.jpg "A deal between two sides that will never be introduced.")

That's a good thing. If everyone knew that a big fund was buying, the price would run away before it had finished.

## Done, but not delivered

Pea's app shows a green tick. Done! But look at the bench. The tomatoes are still sitting with the sellers.

![Pea shows a phone with a green tick while a bag with 320 rupees waits on the bench](images/done.jpg "The deal is fixed. The goods haven't moved.")

A match is only a firm promise. The actual swap, goods one way and money the other, is called **settlement**. In India it normally happens on the next trading day. That's **T+1**: trade day plus one.

If you buy on a Friday, it's usually Monday. There's also an optional [same-day version](https://www.nseindia.com/static/products-services/t0-settlement-cycle) for some shares, but T+1 is still the normal case.

But a lot can happen overnight. What if one of the sellers doesn't show up in the morning? What if Pea has no money?

![A building with the sign Clearing house stands between the tomatoes and the money, under the label T+1](images/clearing-house.jpg "Neither side has to trust the other. Both only have to trust the building in the middle.")

That's why there's a **clearing house** in the middle. It steps between the two and becomes the buyer for every seller, and the seller for every buyer. If one side fails, it still makes sure that the deal is completed. For that, it keeps a [guarantee fund](https://nsearchives.nseindia.com/web/sites/default/files/inline-files/Policy%20on%20Composition%20and%20Contribution%20to%20Core-%20SGF.pdf) ready.

So Pea never has to ask if the stranger under the bag is honest. That's the quiet trick of the whole system: two people who don't know each other, and have no reason to trust each other, can still do business in a second.

If you like this kind of machinery, have a look at [how two people never get the same cinema seat](/blog/how-seat-booking-avoids-double-booking). It's the same battle over who came first.

## A small world

The next evening, Pea has guests. It's the neighbours, Beet and Carrot, and they're in a bad mood.

![Beet and Carrot sit on a green sofa behind a basket of tomatoes while Pea brings tea](images/couch.jpg "Tea with the neighbours. Look at what's hanging on the wall.")

"A stranger bought all our tomatoes yesterday," says Carrot. "We don't even know who!"

![Carrot throws up both arms and says A stranger](images/stranger.jpg "The basket is right there on the table.")

Pea pours the tea and agrees that this is a shame. So they did meet after all. They'll just never know.

Judge Pumpkin has a last case for you. There are **nine** tomatoes on sale, all at ₹40. You want **twelve**, and you'll pay up to ₹41.

![A board shows 9 on sale at 40 rupees, You want 12, up to 41 rupees, and What happens](images/your-turn.jpg "Nine on sale, twelve wanted. Your turn to be the judge.")

You know both rules now. What happens?
