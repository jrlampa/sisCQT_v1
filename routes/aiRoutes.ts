import { Router } from 'express';
import { GroqService } from '../services/groqService.js';

const router = Router();

/**
 * POST /api/ai/chat
 * Endpoint para chat com assistente de engenharia
 */
router.post('/chat', async (req, res) => {
  try {
    const { prompt, context } = req.body;

    if (!prompt) {
      return res.status(400).json({
        success: false,
        error: 'Prompt is required'
      });
    }

    // Verificar disponibilidade
    if (!(await GroqService.isAvailable())) {
      // Se não disponível, tenta obter resposta fallback imediatamente
      const fallback = String((GroqService as any).getFallbackResponse(prompt, context));
      return res.json({
        success: true,
        data: fallback,
        meta: { source: 'offline-fallback' }
      });
    }

    const response = await GroqService.askEngineeringQuestion(prompt, context);

    res.json({
      success: true,
      data: response,
      meta: { source: 'groq-ai' }
    });

  } catch (error) {
    console.error('[AiRoutes] Error processing chat request:', error);

    // Tenta fallback em caso de erro
    try {
      const fallback = String((GroqService as any).getFallbackResponse(req.body.prompt, req.body.context));
      res.json({
        success: true,
        data: fallback,
        meta: { source: 'error-fallback' }
      });
    } catch (fallbackError) {
      res.status(500).json({
        success: false,
        error: 'Internal server error processing AI request'
      });
    }
  }
});

/**
 * GET /api/ai/status
 * Verifica status do serviço de IA
 */
router.get('/status', async (_req, res) => {
  const isAvailable = await GroqService.isAvailable();
  res.json({
    success: true,
    available: isAvailable,
    provider: 'Groq'
  });
});

export const aiRoutes = router;
