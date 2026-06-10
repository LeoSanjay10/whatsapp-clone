package com.whatsappclone.repositories;

import com.whatsappclone.entities.Group;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;

// [SCAFFOLD]
public interface GroupRepository extends JpaRepository<Group, UUID> { }
