<?php

declare(strict_types=1);

namespace Grav\Plugin;

use Grav\Common\Plugin;
use Grav\Plugin\Automatio\DeskController;
use RocketTheme\Toolbox\Event\Event;

/**
 * Adds a research page to the admin of Grav 2. Nothing runs for visitors.
 */
class AutomatioPlugin extends Plugin
{
    /** Who may use the page: the people who may write pages. */
    public const PERMISSION = 'api.pages.write';

    public static function getSubscribedEvents(): array
    {
        return [
            'onApiRegisterRoutes' => ['onApiRegisterRoutes', 0],
            'onApiSidebarItems' => ['onApiSidebarItems', 0],
            'onApiPluginPageInfo' => ['onApiPluginPageInfo', 0],
        ];
    }

    public function onApiRegisterRoutes(Event $event): void
    {
        require_once __DIR__ . '/lib/automatio/autoload.php';
        require_once __DIR__ . '/classes/DeskController.php';
        $event['routes']->post('/automatio/desk', [DeskController::class, 'handle']);
    }

    public function onApiSidebarItems(Event $event): void
    {
        $items = $event['items'] ?? [];
        $items[] = [
            'id' => 'automatio',
            'plugin' => 'automatio',
            'label' => 'Research',
            'icon' => 'fa-magnifying-glass',
            'route' => '/plugin/automatio',
            'priority' => 5,
            'authorize' => self::PERMISSION,
        ];
        $event['items'] = $items;
    }

    public function onApiPluginPageInfo(Event $event): void
    {
        if ($event['plugin'] !== 'automatio') {
            return;
        }
        $event['definition'] = [
            'id' => 'automatio',
            'plugin' => 'automatio',
            'title' => 'Research with Automatio',
            'icon' => 'fa-magnifying-glass',
            'page_type' => 'component',
        ];
    }
}
