package com.whatsappclone.websocket;

import com.whatsappclone.constants.SocketEvents;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

import java.security.Principal;
import java.util.Map;

@Controller
public class ChatSocketController {

    private final SimpMessagingTemplate messaging;

    public ChatSocketController(SimpMessagingTemplate messaging) {
        this.messaging = messaging;
    }

    // Typing indicators only — actual message sending goes through REST (MessageController)
    @MessageMapping("chat.typing")
    public void onTyping(@Payload Map<String, Object> payload, Principal principal) {
        String conversationId = String.valueOf(payload.get("conversationId"));
        boolean typing = Boolean.TRUE.equals(payload.get("typing"));
        String event = typing ? SocketEvents.USER_TYPING : SocketEvents.USER_STOPPED_TYPING;
        messaging.convertAndSend("/topic/conversation." + conversationId,
                Map.of("event", event,
                        "payload", Map.of(
                                "conversationId", conversationId,
                                "userId", principal.getName())));
    }

    @MessageMapping("chat.read")
    public void onRead(@Payload Map<String, Object> payload, Principal principal) {
        // Read receipts — no-op for now
    }
}
