package com.dcasset.accessory.repository;

import com.dcasset.accessory.entity.AccessoryChangeLogEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AccessoryChangeLogRepository extends JpaRepository<AccessoryChangeLogEntity, Long> {

    List<AccessoryChangeLogEntity> findByServerIdOrderByCreatedAtDesc(Long serverId);
}
