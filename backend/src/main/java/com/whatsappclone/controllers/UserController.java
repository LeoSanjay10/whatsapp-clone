package com.whatsappclone.controllers;

import com.whatsappclone.dto.UserDto;
import com.whatsappclone.repositories.UserRepository;
import com.whatsappclone.security.UserPrincipal;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserRepository users;

    public UserController(UserRepository users) {
        this.users = users;
    }

    @GetMapping("/search")
    public List<UserDto> search(@RequestParam String q, @AuthenticationPrincipal UserPrincipal me) {
        return users.findTop20ByUsernameContainingIgnoreCaseOrEmailContainingIgnoreCase(q, q)
                .stream()
                .filter(u -> !u.getId().equals(me.getId()))
                .map(UserDto::from)
                .toList();
    }
}
