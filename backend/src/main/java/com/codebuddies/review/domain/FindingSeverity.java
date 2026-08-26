package com.codebuddies.review.domain;

public enum FindingSeverity {
    CRITICAL(25),
    HIGH(12),
    MEDIUM(5),
    LOW(2),
    INFO(0);

    private final int scorePenalty;

    FindingSeverity(int scorePenalty) {
        this.scorePenalty = scorePenalty;
    }

    public int scorePenalty() {
        return scorePenalty;
    }

    public int rank() {
        return switch (this) {
            case CRITICAL -> 5;
            case HIGH -> 4;
            case MEDIUM -> 3;
            case LOW -> 2;
            case INFO -> 1;
        };
    }
}
