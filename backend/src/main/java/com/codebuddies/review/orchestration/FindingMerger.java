package com.codebuddies.review.orchestration;

import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
public class FindingMerger {

    public List<CandidateFinding> merge(List<CandidateFinding> findings) {
        List<CandidateFinding> result = new ArrayList<>();
        for (CandidateFinding incoming : findings) {
            boolean merged = false;
            for (int i = 0; i < result.size(); i++) {
                CandidateFinding existing = result.get(i);
                if (existing.overlaps(incoming)) {
                    result.set(i, existing.mergeWith(incoming));
                    merged = true;
                    break;
                }
            }
            if (!merged) {
                result.add(incoming);
            }
        }
        return result;
    }
}
