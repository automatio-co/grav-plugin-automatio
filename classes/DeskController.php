<?php

declare(strict_types=1);

namespace Grav\Plugin\Automatio;

use Automatio\AutomatioException;
use Automatio\Client;
use Automatio\Desk;
use Automatio\Markdown;
use Grav\Framework\Psr7\Response;
use Grav\Plugin\Api\Controllers\AbstractApiController;
use Grav\Plugin\Api\Controllers\PagesController;
use Grav\Plugin\Api\Exceptions\ApiException;
use Grav\Plugin\AutomatioPlugin;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

class DeskController extends AbstractApiController
{
    public function handle(ServerRequestInterface $request): ResponseInterface
    {
        $this->requirePermission($request, AutomatioPlugin::PERMISSION);

        $key = getenv('AUTOMATIO_API_KEY') ?: (string) $this->config->get('plugins.automatio.api_key', '');
        $desk = new Desk(
            new Client($key, null, 'grav'),
            $key,
            (string) $this->getUser($request)->username,
            fn (string $title, string $html, string $markdown): array => $this->saveDraft($request, $title, $markdown)
        );
        $answer = $key === ''
            ? ['ok' => false, 'again' => false, 'message' => 'No API key is saved. An administrator adds it in the settings of the Automatio plugin.']
            : $desk->handle($this->getRequestBody($request));

        return new Response(
            200,
            ['Content-Type' => 'application/json', 'Cache-Control' => 'no-store'],
            (string) json_encode($answer, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE)
        );
    }

    /**
     * Saves through Grav's own endpoint for new pages, so its permission checks, events and file rules apply.
     *
     * @return array{url: string, message: string}
     */
    private function saveDraft(ServerRequestInterface $request, string $title, string $markdown): array
    {
        $parent = trim((string) $this->config->get('plugins.automatio.draft_parent', '/'), '/ ');
        $slug = trim((string) preg_replace('/[^a-z0-9]+/', '-', strtolower((string) (iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $title) ?: ''))), '-');
        $slug = trim(substr($slug, 0, 60), '-') . '-' . date('YmdHis');
        $route = ($parent === '' ? '' : '/' . $parent) . '/' . ltrim($slug, '-');

        try {
            (new PagesController($this->grav, $this->config))->create($request->withAttribute('json_body', [
                'route' => $route,
                'title' => $title,
                'content' => Markdown::clean($markdown),
                // The answer is text from the web: Twig never runs in it, whatever the site does by default.
                'header' => ['published' => false, 'process' => ['markdown' => true, 'twig' => false]],
            ]));
        } catch (ApiException $e) {
            throw new AutomatioException('Grav did not save the page: ' . $e->getMessage(), 400, '', $e);
        }

        return ['url' => $route, 'message' => 'Saved as an unpublished page: ' . $route];
    }
}
