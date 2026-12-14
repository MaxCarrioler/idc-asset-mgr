package com.dcasset.accessory.controller;

import com.dcasset.accessory.service.AccessoryChangeLogService;
import com.dcasset.common.dto.AccessoryChangeLogDTO;
import com.dcasset.common.result.Result;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "配件变更记录")
@RestController
@RequestMapping("/api/accessory-change-logs")
@RequiredArgsConstructor
public class AccessoryChangeLogController {

    private final AccessoryChangeLogService accessoryChangeLogService;

    @Operation(summary = "查询指定服务器的配件变更记录")
    @GetMapping
    public Result<List<AccessoryChangeLogDTO>> listByServer(@RequestParam Long serverId) {
        return Result.success(accessoryChangeLogService.listByServerId(serverId));
    }
}
