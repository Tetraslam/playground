package main

import (
	"bufio"
	"fmt"
	"math"
	"os"
	"strings"
)

const depth = 6

type tally struct {
	a, d int
	bits float64
}

func (t tally) left() float64 {
	return (float64(t.a) + .5) / float64(t.a+t.d+1)
}

type reader struct {
	history string
	counts  map[string]tally
	weight  [depth + 1]float64
	bits    float64
}

func newReader() *reader {
	r := &reader{counts: make(map[string]tally)}
	for i := range r.weight {
		r.weight[i] = 1.0 / (depth + 1)
	}
	return r
}

// Each order bets independently. Longer orders sit out at even odds
// until there's enough history to name their first context.
func (r *reader) predict() float64 {
	p := 0.0
	for k, w := range r.weight {
		if k > len(r.history) {
			p += w / 2
		} else {
			p += w * r.counts[r.history[len(r.history)-k:]].left()
		}
	}
	return p
}

func (r *reader) learn(move byte) {
	total := 0.0
	for k, w := range r.weight {
		p := .5
		if k <= len(r.history) {
			key := r.history[len(r.history)-k:]
			t := r.counts[key]
			p = t.left()
			if move == 'a' {
				t.a++
			} else {
				p = 1 - p
				t.d++
			}
			t.bits += math.Log2(2 * p)
			r.counts[key] = t
		}
		r.weight[k] = w * p
		total += w * p
	}
	// Give sidelined orders a way back in when the player changes tactics.
	const share = 1.0 / 64
	for k := range r.weight {
		r.weight[k] = (1-share)*r.weight[k]/total + share/(depth+1)
	}
	r.bits += math.Log2(2 * total)
	r.history += string(move)
	if len(r.history) > depth {
		r.history = r.history[1:]
	}
}

func (r *reader) tell() string {
	var best tally
	var context string
	for key, t := range r.counts {
		if t.bits > best.bits || (t.bits == best.bits && key < context) {
			context, best = key, t
		}
	}
	if best.bits < 1 {
		return "i haven't spotted a tell yet."
	}
	where := "overall"
	if context != "" {
		where = "after " + context
	}
	key := "a"
	if best.d > best.a {
		key = "d"
	}
	return fmt.Sprintf("%s, you picked %s %d times out of %d.", where, key, max(best.a, best.d), best.a+best.d)
}

func main() {
	fmt.Println("telltale / type a for left, d for right. try to keep my score below zero.")
	fmt.Println("send a string of moves, then hit enter. blank line quits. ? means even odds.")
	r := newReader()
	in := bufio.NewScanner(os.Stdin)
	for {
		fmt.Print("\nyou  ")
		if !in.Scan() {
			break
		}
		line := strings.ToLower(strings.TrimSpace(in.Text()))
		if line == "" {
			return
		}
		if strings.Trim(line, "ad") != "" {
			fmt.Println("just a and d, please. i skipped that round.")
			continue
		}
		before := r.bits
		fmt.Print("me   ")
		for i := range len(line) {
			p := r.predict()
			switch {
			case math.Abs(p-.5) < 1e-12:
				fmt.Print("?")
			case p > .5:
				fmt.Print("a")
			default:
				fmt.Print("d")
			}
			r.learn(line[i])
		}
		fmt.Printf("\n%+.2f bits this round, %+.2f total. %s\n", r.bits-before, r.bits, r.tell())
	}
	if err := in.Err(); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}
