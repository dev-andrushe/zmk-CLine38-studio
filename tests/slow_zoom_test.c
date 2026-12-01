/* SPDX-License-Identifier: MIT */
#include <assert.h>
#include <stdio.h>
#include "../src/slow_zoom_logic.h"

static const struct slow_zoom_config cfg = {.counts_per_step = 64, .horizontal_counts_per_step = 8,
                                           .min_interval_ms = 200, .ctrl_settle_ms = 40};

int main(void) {
    struct slow_zoom_state s;
    struct slow_zoom_result r;
    slow_zoom_reset(&s, 0);
    assert(slow_zoom_step(&s, &cfg, 0, 8, 0).zoom == 0);
    assert(s.ctrl_started && s.direction.mode == MIXED_VERTICAL);
    assert(slow_zoom_step(&s, &cfg, 0, 55, 40).zoom == 0); /* 63 counts. */
    r = slow_zoom_step(&s, &cfg, 0, 1, 48);
    assert(r.zoom == 1 && r.horizontal == 0); /* Exactly 64 counts. */
    for (int64_t now = 56; now < 248; now += 8) {
        assert(slow_zoom_step(&s, &cfg, 0, 20000, now).zoom == 0);
    }
    assert(s.remainder == 0); /* Fast flicks never leave a backlog. */
    assert(slow_zoom_step(&s, &cfg, 0, 64, 248).zoom == 1);
    assert(slow_zoom_step(&s, &cfg, 0, -64, 448).zoom == -1);
    assert(slow_zoom_step(&s, &cfg, 0, -32767, 648).zoom == -1); /* At most one notch. */
    for (int64_t now = 656; now < 1200; now += 8) {
        assert(slow_zoom_step(&s, &cfg, 0, 0, now).zoom == 0); /* No inertia/timer output. */
    }

    /* Control must settle before the first wheel report; a fresh motion report
     * is required afterwards, so no zoom is scheduled after a short flick. */
    slow_zoom_reset(&s, 0);
    assert(slow_zoom_step(&s, &cfg, 0, 1000, 1000).zoom == 0);
    assert(slow_zoom_step(&s, &cfg, 0, 0, 1040).zoom == 0);
    assert(slow_zoom_step(&s, &cfg, 0, 1, 1048).zoom == 1);

    /* Horizontal movement emits signed wheel steps on consecutive reports.
     * A horizontal stroke ignores even large Y values until idle. */
    slow_zoom_reset(&s, 0);
    assert(slow_zoom_step(&s, &cfg, 7, 0, 0).horizontal == 0);
    r = slow_zoom_step(&s, &cfg, 1, 0, 8);
    assert(r.horizontal == 1 && r.zoom == 0 && !s.ctrl_started);
    r = slow_zoom_step(&s, &cfg, 19, 1000, 16);
    assert(r.horizontal == 2 && r.zoom == 0 && s.horizontal_remainder == 3);
    r = slow_zoom_step(&s, &cfg, 5, 1000, 24);
    assert(r.horizontal == 1 && r.zoom == 0);
    r = slow_zoom_step(&s, &cfg, -16, 1000, 32);
    assert(r.horizontal == -2 && r.zoom == 0);
    r = slow_zoom_step(&s, &cfg, 0, 1000, 40);
    assert(r.horizontal == 0 && r.zoom == 0 && !s.ctrl_started);
    r = slow_zoom_step(&s, &cfg, 0, 32, 290);
    assert(r.horizontal == 0 && r.zoom == 0 && s.ctrl_started);
    assert(slow_zoom_step(&s, &cfg, 0, 32, 330).zoom == 1);
    r = slow_zoom_step(&s, &cfg, -500, 64, 530);
    assert(r.zoom == 1 && r.horizontal == 0);

    slow_zoom_reset(&s, 0);
    assert(slow_zoom_step(&s, &cfg, -15, 0, 0).horizontal == -1);
    assert(slow_zoom_step(&s, &cfg, -1, 0, 250).horizontal == 0);
    assert(slow_zoom_step(&s, &cfg, -7, 0, 258).horizontal == -1);
    assert(slow_zoom_step(&s, &cfg, 0, 0, 266).horizontal == 0);
    slow_zoom_reset(&s, 300);
    assert(slow_zoom_step(&s, &cfg, 8, 0, 300).horizontal == 1);

    /* Equal diagonals choose vertical, not a horizontal gesture. */
    slow_zoom_reset(&s, 0);
    r = slow_zoom_step(&s, &cfg, -100, -100, 0);
    assert(r.horizontal == 0 && r.zoom == 0);
    r = slow_zoom_step(&s, &cfg, -100, -1, 40);
    assert(r.horizontal == 0 && r.zoom == -1);

    /* A pause or leaving/re-entering L8 discards fractional steps. */
    slow_zoom_reset(&s, 0);
    assert(slow_zoom_step(&s, &cfg, 0, 60, 0).zoom == 0);
    assert(slow_zoom_step(&s, &cfg, 0, 8, 250).zoom == 0);
    assert(s.remainder == 8);
    slow_zoom_reset(&s, 300);
    assert(slow_zoom_step(&s, &cfg, 0, -8, 300).zoom == 0);
    assert(slow_zoom_step(&s, &cfg, 0, -56, 340).zoom == -1);

    /* Direction reversal clears old signed remainder instead of resisting it. */
    slow_zoom_reset(&s, 0);
    assert(slow_zoom_step(&s, &cfg, 0, 32, 0).zoom == 0);
    assert(slow_zoom_step(&s, &cfg, 0, -32, 40).zoom == 0);
    assert(slow_zoom_step(&s, &cfg, 0, -32, 48).zoom == -1);
    puts("slow zoom: fine zoom, continuous horizontal wheel, direction lock and reset tests passed");
}
