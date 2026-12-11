package main

import (
	"math"
	"strings"
	"testing"
)

func TestBetsSettleAtQuotedOdds(t *testing.T) {
	r := newReader()
	moves := strings.Repeat("aadd", 50) + strings.Repeat("ad", 100)
	for i := range len(moves) {
		p := r.predict()
		if moves[i] == 'd' {
			p = 1 - p
		}
		before := r.bits
		r.learn(moves[i])
		if math.Abs(r.bits-before-math.Log2(2*p)) > 1e-10 {
			t.Fatalf("move %d: score disagrees with forecast", i)
		}
	}
	if r.predict() < .9 {
		t.Fatal("failed to learn the new alternation")
	}
}

func TestBalancedButPredictable(t *testing.T) {
	r := newReader()
	for _, move := range strings.Repeat("aadd", 8) {
		r.learn(byte(move))
	}
	if r.bits < 12 || !strings.Contains(r.tell(), "8 times out of 8") {
		t.Fatalf("missed doublets: %.2f bits, %s", r.bits, r.tell())
	}
}
