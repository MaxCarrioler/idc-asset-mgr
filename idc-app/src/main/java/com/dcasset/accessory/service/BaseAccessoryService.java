package com.dcasset.accessory.service;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.function.Supplier;

public abstract class BaseAccessoryService<E, D> {

    protected abstract JpaRepository<E, Long> getRepository();

    protected abstract Supplier<E> entitySupplier();

    protected abstract void copyDtoToEntity(D dto, E entity);

    protected abstract void copyEntityToDto(E entity, D dto);

    protected abstract List<E> findByServerId(Long serverId);

    protected abstract String notFoundMessage(Long id);

    /** 子类配件类型名称，用于审计日志（如 "CPU"、"硬盘"） */
    protected abstract String getTypeName();

    /** 将实体转为详情 Map，用于审计日志快照 */
    protected abstract Map<String, Object> toDetailsMap(E entity);

    /** 子类提供审计服务，返回 null 则不记录审计日志 */
    protected AccessoryChangeLogService getAuditService() {
        return null;
    }

    /**
     * 检查序列号是否重复。默认不检查，子类可覆盖实现。
     * 仅在新增时调用（编辑时允许保留原序列号）。
     */
    protected void checkDuplicateSerialNumber(D dto) {
        // 默认不检查，由 HardDiskService / PowerModuleService 覆盖
    }

    /** 检查序列号是否已存在于指定服务器，返回 true 表示已存在 */
    public boolean existsByServerIdAndSerialNumber(Long serverId, String serialNumber) {
        return false;
    }

    public List<D> listByServerId(Long serverId) {
        return findByServerId(serverId).stream().map(this::toDto).toList();
    }

    public D getById(Long id) {
        return toDto(findEntity(id));
    }

    @Transactional
    public D create(D dto) {
        checkDuplicateSerialNumber(dto);
        E entity = entitySupplier().get();
        copyDtoToEntity(dto, entity);
        setIdNull(entity);
        D saved = toDto(getRepository().save(entity));
        logChange(dto, "ADD", null);
        return saved;
    }

    @Transactional
    public D update(Long id, D dto) {
        E entity = findEntity(id);
        copyDtoToEntity(dto, entity);
        return toDto(getRepository().save(entity));
    }

    @Transactional
    public void delete(Long id) {
        getRepository().delete(findEntity(id));
    }

    /**
     * 删减配件：删除并记录审计日志。
     * 前端调用此接口时传入原因，后端同时完成删除和留痕。
     */
    @Transactional
    public void reduce(Long id, String reason) {
        E entity = findEntity(id);
        Map<String, Object> details = toDetailsMap(entity);
        Long serverId = extractServerId(entity);
        getRepository().delete(entity);
        getRepository().flush();
        logChange(details, "REMOVE", serverId, reason);
    }

    protected E findEntity(Long id) {
        return getRepository().findById(id)
                .orElseThrow(() -> new IllegalArgumentException(notFoundMessage(id)));
    }

    protected D toDto(E entity) {
        D dto = newDto();
        copyEntityToDto(entity, dto);
        return dto;
    }

    protected abstract D newDto();

    protected abstract void setIdNull(E entity);

    /* ---- 审计日志辅助 ---- */

    private void logChange(Object dtoOrDetails, String operation, String reason) {
        AccessoryChangeLogService auditService = getAuditService();
        if (auditService == null) return;
        try {
            com.dcasset.common.dto.AccessoryChangeLogDTO log = new com.dcasset.common.dto.AccessoryChangeLogDTO();
            log.setAccessoryType(getTypeName());
            log.setOperation(operation);
            log.setReason(reason);
            if (dtoOrDetails instanceof Map) {
                @SuppressWarnings("unchecked")
                Map<String, Object> details = (Map<String, Object>) dtoOrDetails;
                log.setDetail(details.toString());
                Object sid = details.get("serverId");
                if (sid instanceof Number) {
                    log.setServerId(((Number) sid).longValue());
                }
            }
            auditService.logChange(log);
        } catch (Exception ignored) {
            // 审计日志写入失败不影响主流程
        }
    }

    private void logChange(Map<String, Object> details, String operation, Long serverId, String reason) {
        AccessoryChangeLogService auditService = getAuditService();
        if (auditService == null) return;
        try {
            com.dcasset.common.dto.AccessoryChangeLogDTO log = new com.dcasset.common.dto.AccessoryChangeLogDTO();
            log.setServerId(serverId);
            log.setAccessoryType(getTypeName());
            log.setOperation(operation);
            log.setDetail(details.toString());
            log.setReason(reason);
            auditService.logChange(log);
        } catch (Exception ignored) {
            // 审计日志写入失败不影响主流程
        }
    }

    /**
     * 通过反射从实体中提取 serverId。
     * BaseAccessoryEntity 及其子类均有 getServerId() 方法。
     */
    private Long extractServerId(E entity) {
        try {
            java.lang.reflect.Method m = entity.getClass().getMethod("getServerId");
            Object val = m.invoke(entity);
            return val instanceof Number ? ((Number) val).longValue() : null;
        } catch (Exception e) {
            return null;
        }
    }
}
