package com.itconv.erp.module.system.menu;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.itconv.erp.common.exception.BusinessException;
import com.itconv.erp.common.exception.ErrorCode;
import com.itconv.erp.common.security.AuthUser;
import com.itconv.erp.common.tenant.TenantContext;
import com.itconv.erp.module.system.role.MenuPermissionRow;
import com.itconv.erp.module.system.role.PermissionService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class MenuService {

    private final MenuRepository menuRepository;
    private final PermissionService permissionService;

    /**
     * 사용 중인 메뉴를 트리로 돌려준다.
     * 상위 메뉴가 사용 안 함이면 그 아래 메뉴도 나오지 않는다 (최상위에서 닿는 메뉴만 포함).
     * 관리자가 아니면 조회 권한이 있는 메뉴만 나오고, 버튼 값은 사용자가 쓸 수 있는 기능으로 바뀐다.
     */
    public List<MenuDto.MenuResponse> findMenuTree(AuthUser user) {
        List<Menu> all = menuRepository.findByTenantIdAndUseYnOrderBySortOrderAscMenuCodeAsc(TenantContext.get(), "Y");
        boolean admin = permissionService.isAdmin(user);
        Map<String, MenuPermissionRow> permissions = admin ? Map.of() : permissionService.permissionsOf(user);
        List<Menu> menus = admin
                ? all
                : all.stream()
                        .filter(m -> m.getMenuPath() == null
                                || (permissions.containsKey(m.getMenuCode()) && "Y".equals(permissions.get(m.getMenuCode()).inquiryYn())))
                        .toList();

        Map<String, List<Menu>> childrenByParent = menus.stream()
                .filter(m -> m.getParentMenuCode() != null)
                .collect(Collectors.groupingBy(Menu::getParentMenuCode, LinkedHashMap::new, Collectors.toList()));
        List<Menu> roots = menus.stream()
                .filter(m -> m.getParentMenuCode() == null)
                .toList();

        return toTree(roots, childrenByParent, permissions);
    }

    /** 메뉴관리 화면용: 사용 안 함 메뉴까지 전부 */
    public List<MenuDto.MenuDetail> findAll() {
        return menuRepository.findByTenantIdOrderBySortOrderAscMenuCodeAsc(TenantContext.get()).stream()
                .map(MenuDto.MenuDetail::from)
                .toList();
    }

    /**
     * 신규와 수정을 한 트랜잭션으로 저장한다. 하나라도 실패하면 전부 취소된다.
     * 같은 요청 안에서 새 상위 메뉴와 그 하위 메뉴를 함께 보낼 때는 상위 메뉴가 앞에 있어야 한다.
     */
    @Transactional
    public List<MenuDto.MenuDetail> saveAll(List<MenuDto.SaveRequest> requests) {
        String tenantId = TenantContext.get();
        for (MenuDto.SaveRequest request : requests) {
            if (request.id() == null) {
                if (menuRepository.existsByTenantIdAndMenuCode(tenantId, request.menuCode())) {
                    throw new BusinessException(ErrorCode.DUPLICATE, "이미 존재하는 메뉴코드입니다: " + request.menuCode());
                }
                if (request.parentMenuCode() != null
                        && !menuRepository.existsByTenantIdAndMenuCode(tenantId, request.parentMenuCode())) {
                    throw new BusinessException(ErrorCode.INVALID_INPUT, "상위 메뉴가 없습니다: " + request.parentMenuCode());
                }
                menuRepository.save(Menu.create(tenantId, request));
            } else {
                Menu menu = menuRepository.findByIdAndTenantId(request.id(), tenantId)
                        .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "메뉴를 찾을 수 없습니다: " + request.id()));
                menu.update(request);
            }
        }
        menuRepository.flush();
        return findAll();
    }

    private List<MenuDto.MenuResponse> toTree(
            List<Menu> nodes, Map<String, List<Menu>> childrenByParent, Map<String, MenuPermissionRow> permissions) {
        List<MenuDto.MenuResponse> result = new ArrayList<>();
        for (Menu menu : nodes) {
            List<MenuDto.MenuResponse> children =
                    toTree(childrenByParent.getOrDefault(menu.getMenuCode(), List.of()), childrenByParent, permissions);
            // 화면 경로도 없고 보여줄 하위 메뉴도 없는 그룹은 숨긴다
            if (menu.getMenuPath() == null && children.isEmpty()) {
                continue;
            }
            result.add(MenuDto.MenuResponse.of(menu, children, permissions.get(menu.getMenuCode())));
        }
        return result;
    }
}
