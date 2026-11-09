package com.itconv.erp.module.system.role;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.itconv.erp.common.exception.BusinessException;
import com.itconv.erp.common.exception.ErrorCode;
import com.itconv.erp.common.tenant.TenantContext;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class RoleService {

    private final SysRoleRepository roleRepository;
    private final SysUserRoleRepository userRoleRepository;
    private final SysRoleMenuRepository roleMenuRepository;
    private final RoleQueryMapper queryMapper;

    public List<RoleDto.RoleRow> findRoles() {
        return queryMapper.findRoles(TenantContext.get());
    }

    public List<RoleDto.RoleMenuRow> findRoleMenus(String roleCode) {
        String tenantId = TenantContext.get();
        findRole(tenantId, roleCode);
        return queryMapper.findRoleMenus(tenantId, roleCode);
    }

    /** 역할 추가·수정·삭제와 메뉴 권한을 한 트랜잭션으로 저장한다 */
    @Transactional
    public void save(RoleDto.SaveRequest request) {
        String tenantId = TenantContext.get();

        for (String roleCode : RoleDto.SaveRequest.orEmpty(request.deletedRoles())) {
            SysRole role = findRole(tenantId, roleCode);
            if (role.isAdmin()) {
                throw new BusinessException(ErrorCode.INVALID_INPUT, "관리자 역할은 삭제할 수 없습니다.");
            }
            if (userRoleRepository.existsByTenantIdAndRoleId(tenantId, role.getId())) {
                throw new BusinessException(ErrorCode.INVALID_INPUT,
                        "사용자가 지정된 역할은 삭제할 수 없습니다: " + role.getRoleName());
            }
            roleRepository.delete(role);
        }

        for (RoleDto.RoleSave r : RoleDto.SaveRequest.orEmpty(request.roles())) {
            if (r.added()) {
                if (roleRepository.existsByTenantIdAndRoleCode(tenantId, r.roleCode())) {
                    throw new BusinessException(ErrorCode.DUPLICATE, "이미 있는 역할 코드입니다: " + r.roleCode());
                }
                roleRepository.save(SysRole.create(tenantId, r));
            } else {
                findRole(tenantId, r.roleCode()).update(r);
            }
        }

        if (request.permissionRoleCode() != null && !request.permissionRoleCode().isBlank()) {
            SysRole role = findRole(tenantId, request.permissionRoleCode());
            if (role.isAdmin()) {
                throw new BusinessException(ErrorCode.INVALID_INPUT, "관리자 역할은 모든 메뉴를 사용하므로 권한을 지정할 수 없습니다.");
            }
            Set<String> assignable = queryMapper.findRoleMenus(tenantId, role.getRoleCode()).stream()
                    .map(RoleDto.RoleMenuRow::menuCode)
                    .collect(Collectors.toSet());
            // 화면의 체크 상태로 통째로 바꾼다. 허용이 하나도 없는 메뉴는 저장하지 않는다
            roleMenuRepository.deleteAllOfRole(tenantId, role.getId());
            for (RoleDto.PermissionSave p : RoleDto.SaveRequest.orEmpty(request.permissions())) {
                if (p.anyAllowed()) {
                    if (!assignable.contains(p.menuCode())) {
                        throw new BusinessException(ErrorCode.INVALID_INPUT, "권한을 지정할 수 없는 메뉴입니다: " + p.menuCode());
                    }
                    roleMenuRepository.save(SysRoleMenu.create(tenantId, role.getId(), p));
                }
            }
        }
    }

    private SysRole findRole(String tenantId, String roleCode) {
        return roleRepository.findByTenantIdAndRoleCode(tenantId, roleCode)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "역할이 없습니다: " + roleCode));
    }
}
