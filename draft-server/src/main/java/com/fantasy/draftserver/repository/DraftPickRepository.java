package com.fantasy.draftserver.repository;

import com.fantasy.draftserver.model.DraftPick;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface DraftPickRepository extends JpaRepository<DraftPick, Long> {
}
