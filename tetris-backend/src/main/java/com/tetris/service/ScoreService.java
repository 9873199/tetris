package com.tetris.service;

import com.tetris.entity.Score;
import com.tetris.repository.ScoreRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class ScoreService {

    @Autowired
    private ScoreRepository scoreRepository;

    public Score saveScore(String nickname, Integer score) {
        if (nickname == null || nickname.trim().isEmpty()) {
            nickname = "匿名玩家";
        }
        if (score == null || score < 0) {
            score = 0;
        }
        Score newScore = new Score(nickname.trim(), score);
        return scoreRepository.save(newScore);
    }

    public List<Score> getTopScores() {
        return scoreRepository.findTop10ByOrderByScoreDescCreatedAtAsc();
    }
}
