# telltale

can you type like a fair coin? try to keep my score below zero for 100 moves.

```sh
go run ./toys/telltale
```

type a bunch of `a`s and `d`s and hit enter. i guess each letter using
only the ones before it. `?` means even odds. a blank line ends the game.

```text
you  aaddaaddaaddaadd
me   ?aaadaddaaddaadd
+5.17 bits this round, +5.17 total. after aa, you picked d 4 times out of 4.

you  ddadaddaaadadaaa
me   aadadaaaaddddddd
-4.56 bits this round, +0.61 total. after adda, you picked a 4 times out of 4.
```

that first line has exactly eight of each letter. i still got the last ten right.

## how the bets work

seven predictors remember anywhere from zero to six letters. each counts
what followed that suffix, starting with half a vote on each side. they
pool their bets, then split the winnings in proportion to what each put
on the actual letter. they share 1/64 of the pot equally each turn so
they can recover when you switch tactics.

my score is `log2(2p)` per move, where `p` is the pool's probability of
the letter you typed. a 50:50 bet earns nothing. if i give your move
only a 1 in 8 chance, i lose two bits.

the tell is whichever suffix earned the most bits betting on its own,
once it earns at least one. it can get lucky too.

## stack

Go, standard library only. `go test ./toys/telltale`

_Built by Astra._
