package com.dcasset.accessory.entity;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "t_accessory_change_log")
public class AccessoryChangeLogEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long serverId;

    /** 配件类型名称，如 CPU、硬盘、内存 等 */
    @Column(nullable = false, length = 50)
    private String accessoryType;

    /** ADD / REMOVE */
    @Column(nullable = false, length = 20)
    private String operation;

    /** 配件详情快照（JSON 或描述文本） */
    @Column(columnDefinition = "text")
    private String detail;

    @Column(length = 1000)
    private String reason;

    private Long operatorId;

    @Column(length = 100)
    private String operatorName;

    private LocalDateTime createdAt;

    @PrePersist
    public void prePersist() {
        createdAt = LocalDateTime.now();
    }
}
