package com.dcasset.accessory.controller;

import com.dcasset.common.result.Result;
import com.dcasset.accessory.service.BaseAccessoryService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

public abstract class BaseAccessoryController<D> {

    protected abstract BaseAccessoryService<?, D> getService();

    protected abstract String getTypeName();

    @GetMapping
    public Result<List<D>> listByServer(@RequestParam("serverId") Long serverId) {
        return Result.success(getService().listByServerId(serverId));
    }

    @GetMapping("/{id}")
    public Result<D> getById(@PathVariable Long id) {
        return Result.success(getService().getById(id));
    }

    @PostMapping
    public Result<D> create(@Valid @RequestBody D dto) {
        return Result.success("新增" + getTypeName() + "成功", getService().create(dto));
    }

    @PutMapping("/{id}")
    public Result<D> update(@PathVariable Long id, @Valid @RequestBody D dto) {
        return Result.success("更新" + getTypeName() + "成功", getService().update(id, dto));
    }

    @DeleteMapping("/{id}")
    public Result<Void> delete(@PathVariable Long id) {
        getService().delete(id);
        return Result.success("删除" + getTypeName() + "成功", null);
    }

    /**
     * 删减配件：删除配件并记录审计日志。
     * 请求体可包含 { "reason": "..." } 说明删减原因。
     */
    @DeleteMapping("/{id}/reduce")
    public Result<Void> reduce(@PathVariable Long id,
                               @RequestBody(required = false) Map<String, String> body) {
        String reason = body != null ? body.get("reason") : null;
        getService().reduce(id, reason);
        return Result.success("删减" + getTypeName() + "成功", null);
    }

    /**
     * 检查序列号是否已存在于指定服务器。
     * 用于前端新增配件时的重复预检。
     */
    @GetMapping("/check-serial")
    public Result<Boolean> checkSerialNumber(@RequestParam Long serverId,
                                             @RequestParam String serialNumber) {
        return Result.success(getService().existsByServerIdAndSerialNumber(serverId, serialNumber));
    }
}
