package com.tetris.controller;

import com.tetris.entity.Score;
import com.tetris.service.ScoreService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/scores")
@CrossOrigin(origins = "*")
public class ScoreController {

    @Autowired
    private ScoreService scoreService;

    @PostMapping
    public ResponseEntity<Map<String, Object>> saveScore(@RequestBody Map<String, Object> request) {
        String nickname = (String) request.get("nickname");
        Integer score = request.get("score") instanceof Number ? ((Number) request.get("score")).intValue() : null;

        Map<String, Object> response = new HashMap<>();

        if (score == null) {
            response.put("success", false);
            response.put("message", "分数不能为空");
            return ResponseEntity.badRequest().body(response);
        }

        Score saved = scoreService.saveScore(nickname, score);
        response.put("success", true);
        response.put("message", "分数保存成功");
        response.put("data", saved);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/top")
    public ResponseEntity<Map<String, Object>> getTopScores() {
        List<Score> topScores = scoreService.getTopScores();
        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("data", topScores);
        return ResponseEntity.ok(response);
    }
}
