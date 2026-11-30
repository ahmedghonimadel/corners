<?php

declare(strict_types=1);

namespace Tests\Feature\Admin\Sales;

use App\Enums\FormType;
use App\Enums\LeadActivityType;
use App\Enums\LeadSource;
use App\Enums\LeadStatus;
use App\Models\FormSubmission;
use App\Models\Lead;
use App\Models\LeadActivity;
use App\Models\Order;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\Permission;
use Tests\TestCase;

class LeadsPipelineTest extends TestCase
{
    use RefreshDatabase;

    private User $sales;

    private User $otherSales;

    private User $admin;

    private User $superAdmin;

    private User $support;

    private User $customer;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);

        $this->sales = User::factory()->create(['name' => 'Sara Sales']);
        $this->sales->assignRole('sales');

        $this->otherSales = User::factory()->create(['name' => 'Ali Sales']);
        $this->otherSales->assignRole('sales');

        $this->admin = User::factory()->create(['name' => 'Amina Admin']);
        $this->admin->assignRole('admin');

        $this->superAdmin = User::factory()->create(['name' => 'Zayd Super']);
        $this->superAdmin->assignRole('super-admin');

        $this->support = User::factory()->create(['name' => 'Sami Support']);
        $this->support->assignRole('support');

        $this->customer = User::factory()->create(['name' => 'Customer User']);
        $this->customer->assignRole('customer');
    }

    public function test_guests_are_rejected_with_401_on_all_lead_endpoints(): void
    {
        $lead = Lead::factory()->create();
        $submission = FormSubmission::factory()->create();

        $this->getJson('/api/v1/admin/leads')->assertUnauthorized();
        $this->getJson('/api/v1/admin/leads/summary')->assertUnauthorized();
        $this->getJson('/api/v1/admin/lead-assignees')->assertUnauthorized();
        $this->postJson('/api/v1/admin/leads', [])->assertUnauthorized();
        $this->getJson("/api/v1/admin/leads/{$lead->id}")->assertUnauthorized();
        $this->patchJson("/api/v1/admin/leads/{$lead->id}", [])->assertUnauthorized();
        $this->deleteJson("/api/v1/admin/leads/{$lead->id}")->assertUnauthorized();
        $this->postJson("/api/v1/admin/leads/{$lead->id}/activities", [])->assertUnauthorized();
        $this->postJson("/api/v1/admin/form-submissions/{$submission->id}/lead", [])->assertUnauthorized();
    }

    public function test_customers_and_support_are_forbidden_with_403_on_all_lead_endpoints(): void
    {
        $lead = Lead::factory()->create();
        $submission = FormSubmission::factory()->create();

        foreach ([$this->customer, $this->support] as $user) {
            $this->actingAs($user)->getJson('/api/v1/admin/leads')->assertForbidden();
            $this->actingAs($user)->getJson('/api/v1/admin/leads/summary')->assertForbidden();
            $this->actingAs($user)->getJson('/api/v1/admin/lead-assignees')->assertForbidden();
            $this->actingAs($user)->postJson('/api/v1/admin/leads', [
                'name' => 'Mariam',
                'phone' => '+971501234567',
                'source' => LeadSource::Whatsapp->value,
            ])->assertForbidden();
            $this->actingAs($user)->getJson("/api/v1/admin/leads/{$lead->id}")->assertForbidden();
            $this->actingAs($user)->patchJson("/api/v1/admin/leads/{$lead->id}", ['name' => 'Changed'])->assertForbidden();
            $this->actingAs($user)->deleteJson("/api/v1/admin/leads/{$lead->id}")->assertForbidden();
            $this->actingAs($user)->postJson("/api/v1/admin/leads/{$lead->id}/activities", [
                'type' => LeadActivityType::Note->value,
                'body' => 'Note',
            ])->assertForbidden();
            $this->actingAs($user)->postJson("/api/v1/admin/form-submissions/{$submission->id}/lead")->assertForbidden();
        }
    }

    public function test_sales_permissions_allow_crud_except_assign_endpoint_and_delete(): void
    {
        $lead = Lead::factory()->assignedTo($this->sales)->create();
        $submission = FormSubmission::factory()->create();

        $this->actingAs($this->sales)->getJson('/api/v1/admin/leads')->assertOk();
        $this->actingAs($this->sales)->getJson('/api/v1/admin/leads/summary')->assertOk();
        $this->actingAs($this->sales)->getJson('/api/v1/admin/lead-assignees')->assertForbidden();
        $this->actingAs($this->sales)->getJson("/api/v1/admin/leads/{$lead->id}")->assertOk();
        $this->actingAs($this->sales)->patchJson("/api/v1/admin/leads/{$lead->id}", [
            'interest' => 'Updated interest',
        ])->assertOk();
        $this->actingAs($this->sales)->postJson("/api/v1/admin/leads/{$lead->id}/activities", [
            'type' => LeadActivityType::Call->value,
            'body' => 'Called customer',
        ])->assertCreated();
        $this->actingAs($this->sales)->postJson('/api/v1/admin/leads', [
            'name' => 'New Client',
            'phone' => '+971509876543',
            'source' => LeadSource::Phone->value,
        ])->assertCreated();
        $this->actingAs($this->sales)->postJson("/api/v1/admin/form-submissions/{$submission->id}/lead")->assertCreated();
        $this->actingAs($this->sales)->deleteJson("/api/v1/admin/leads/{$lead->id}")->assertForbidden();
    }

    public function test_admin_and_super_admin_can_access_all_lead_endpoints_including_assignees_and_delete(): void
    {
        foreach ([$this->admin, $this->superAdmin] as $actor) {
            $lead = Lead::factory()->assignedTo($this->sales)->create();

            $this->actingAs($actor)->getJson('/api/v1/admin/lead-assignees')->assertOk();
            $this->actingAs($actor)->getJson("/api/v1/admin/leads/{$lead->id}")->assertOk();
            $this->actingAs($actor)->deleteJson("/api/v1/admin/leads/{$lead->id}")->assertNoContent();
            $this->assertSoftDeleted('leads', ['id' => $lead->id]);
        }
    }

    public function test_lead_assignees_lists_users_with_leads_view_directly_via_role_or_super_admin_sorted_by_name(): void
    {
        $directUser = User::factory()->create(['name' => 'Bilal Direct']);
        $directUser->givePermissionTo(Permission::findByName('leads.view', 'web'));

        $response = $this->actingAs($this->admin)
            ->getJson('/api/v1/admin/lead-assignees')
            ->assertOk();

        $names = collect($response->json('data'))->pluck('name')->all();

        $this->assertSame([
            'Ali Sales',
            'Amina Admin',
            'Bilal Direct',
            'Sara Sales',
            'Zayd Super',
        ], $names);

        $firstRow = $response->json('data.0');
        $this->assertSame(['id', 'name'], array_keys($firstRow));
    }

    public function test_visibility_sales_sees_only_own_and_unassigned_leads_and_gets_403_on_others(): void
    {
        $ownLead = Lead::factory()->assignedTo($this->sales)->create(['name' => 'Own Lead']);
        $unassignedLead = Lead::factory()->assignedTo(null)->create(['name' => 'Unassigned Lead']);
        $otherLead = Lead::factory()->assignedTo($this->otherSales)->create(['name' => 'Other Lead']);

        $indexRes = $this->actingAs($this->sales)
            ->getJson('/api/v1/admin/leads')
            ->assertOk();

        $ids = collect($indexRes->json('data'))->pluck('id')->all();
        $this->assertContains($ownLead->id, $ids);
        $this->assertContains($unassignedLead->id, $ids);
        $this->assertNotContains($otherLead->id, $ids);

        // Own & unassigned are visible
        $this->actingAs($this->sales)->getJson("/api/v1/admin/leads/{$ownLead->id}")->assertOk();
        $this->actingAs($this->sales)->getJson("/api/v1/admin/leads/{$unassignedLead->id}")->assertOk();

        // Another user's lead -> 403 on show, update, activities
        $this->actingAs($this->sales)->getJson("/api/v1/admin/leads/{$otherLead->id}")->assertForbidden();
        $this->actingAs($this->sales)->patchJson("/api/v1/admin/leads/{$otherLead->id}", [
            'interest' => 'Hijack',
        ])->assertForbidden();
        $this->actingAs($this->sales)->postJson("/api/v1/admin/leads/{$otherLead->id}/activities", [
            'type' => LeadActivityType::Note->value,
            'body' => 'Should be forbidden',
        ])->assertForbidden();
    }

    public function test_visibility_admin_with_leads_assign_sees_and_updates_all_leads(): void
    {
        $saraLead = Lead::factory()->assignedTo($this->sales)->create();
        $aliLead = Lead::factory()->assignedTo($this->otherSales)->create();
        $unassigned = Lead::factory()->assignedTo(null)->create();

        $res = $this->actingAs($this->admin)
            ->getJson('/api/v1/admin/leads')
            ->assertOk();

        $ids = collect($res->json('data'))->pluck('id')->all();
        $this->assertEqualsCanonicalizing([$saraLead->id, $aliLead->id, $unassigned->id], $ids);

        $this->actingAs($this->admin)
            ->patchJson("/api/v1/admin/leads/{$aliLead->id}", ['interest' => 'VIP customer'])
            ->assertOk()
            ->assertJsonPath('data.interest', 'VIP customer');
    }

    public function test_creating_lead_assigns_to_creator_when_lacking_leads_assign_and_leaves_unassigned_for_admin(): void
    {
        // Sales user with no assigned_to_id -> assigned to self, logs nothing
        $salesRes = $this->actingAs($this->sales)
            ->postJson('/api/v1/admin/leads', [
                'name' => 'Mariam Ali',
                'phone' => '+971501234567',
                'source' => LeadSource::Whatsapp->value,
                'interest' => 'Dining table for 8, oak',
                'estimated_value' => 450000,
                'next_follow_up_at' => now()->addDay()->toIso8601String(),
            ])
            ->assertCreated();

        $salesRes->assertJsonPath('data.status', LeadStatus::New->value)
            ->assertJsonPath('data.assignee.id', $this->sales->id)
            ->assertJsonPath('data.assignee.name', 'Sara Sales')
            ->assertJsonPath('data.estimated_value.amount', 450000)
            ->assertJsonPath('data.estimated_value.currency', 'AED')
            ->assertJsonPath('data.activities_count', 0);

        $this->assertDatabaseCount('lead_activities', 0);

        // Admin user with no assigned_to_id -> stays unassigned
        $adminRes = $this->actingAs($this->admin)
            ->postJson('/api/v1/admin/leads', [
                'name' => 'Walk-in Client',
                'email' => 'walkin@example.com',
                'source' => LeadSource::WalkIn->value,
            ])
            ->assertCreated();

        $adminRes->assertJsonPath('data.assignee', null)
            ->assertJsonPath('data.estimated_value', null);
    }

    public function test_creating_lead_validates_contact_source_assignee_permission_and_does_not_mass_assign_created_by(): void
    {
        // Missing both phone and email -> 422
        $this->actingAs($this->admin)
            ->postJson('/api/v1/admin/leads', [
                'name' => 'No Contact',
                'source' => LeadSource::Phone->value,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['phone']);

        // Invalid source & negative estimated_value & old next_follow_up_at -> 422
        $this->actingAs($this->admin)
            ->postJson('/api/v1/admin/leads', [
                'name' => 'Bad Fields',
                'phone' => '+971501111111',
                'source' => 'telepathy',
                'estimated_value' => -100,
                'next_follow_up_at' => now()->subDays(3)->toIso8601String(),
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['source', 'estimated_value', 'next_follow_up_at']);

        // Assignee without leads.view -> 422
        $this->actingAs($this->admin)
            ->postJson('/api/v1/admin/leads', [
                'name' => 'Invalid Assignee',
                'phone' => '+971501111111',
                'source' => LeadSource::Phone->value,
                'assigned_to_id' => $this->support->id,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['assigned_to_id']);

        // Forged created_by_id is ignored and model does not allow mass assignment
        $this->assertNotContains('created_by_id', (new Lead)->getFillable());

        $res = $this->actingAs($this->sales)
            ->postJson('/api/v1/admin/leads', [
                'name' => 'Forged Creator',
                'phone' => '+971502222222',
                'source' => LeadSource::Instagram->value,
                'created_by_id' => $this->customer->id,
            ])
            ->assertCreated();

        $this->assertDatabaseHas('leads', [
            'id' => $res->json('data.id'),
            'created_by_id' => $this->sales->id,
        ]);
    }

    public function test_assignment_rule_sales_can_claim_unassigned_or_unassign_own_but_cannot_assign_to_other(): void
    {
        // Sales cannot create a lead assigned to someone else -> 403
        $this->actingAs($this->sales)
            ->postJson('/api/v1/admin/leads', [
                'name' => 'Assign Attempt',
                'phone' => '+971503333333',
                'source' => LeadSource::Phone->value,
                'assigned_to_id' => $this->otherSales->id,
            ])
            ->assertForbidden();

        // Sales can claim an unassigned lead
        $unassigned = Lead::factory()->assignedTo(null)->create();
        $this->actingAs($this->sales)
            ->patchJson("/api/v1/admin/leads/{$unassigned->id}", [
                'assigned_to_id' => $this->sales->id,
            ])
            ->assertOk()
            ->assertJsonPath('data.assignee.id', $this->sales->id);

        // Sales cannot reassign their own lead to someone else -> 403
        $this->actingAs($this->sales)
            ->patchJson("/api/v1/admin/leads/{$unassigned->id}", [
                'assigned_to_id' => $this->otherSales->id,
            ])
            ->assertForbidden();

        // Sales can unassign their own lead (set to null)
        $this->actingAs($this->sales)
            ->patchJson("/api/v1/admin/leads/{$unassigned->id}", [
                'assigned_to_id' => null,
            ])
            ->assertOk()
            ->assertJsonPath('data.assignee', null);
    }

    public function test_assignment_rule_admin_can_assign_to_any_user_with_leads_view(): void
    {
        $lead = Lead::factory()->assignedTo(null)->create();

        $this->actingAs($this->admin)
            ->patchJson("/api/v1/admin/leads/{$lead->id}", [
                'assigned_to_id' => $this->otherSales->id,
            ])
            ->assertOk()
            ->assertJsonPath('data.assignee.id', $this->otherSales->id);
    }

    public function test_index_filters_by_search_with_escaped_like_wildcards(): void
    {
        $fatima = Lead::factory()->create([
            'name' => 'Fatima Al Nahyan',
            'email' => 'fatima@example.com',
            'phone' => '+971509998877',
        ]);
        $percentLead = Lead::factory()->create([
            'name' => '100% VIP Deal',
            'email' => 'vip@example.com',
            'phone' => '+971551112233',
        ]);
        Lead::factory()->create([
            'name' => '1000 Regular Deal',
            'email' => 'regular@example.com',
            'phone' => '+971554445566',
        ]);

        $this->actingAs($this->admin)
            ->getJson('/api/v1/admin/leads?search=Fatima')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $fatima->id);

        $this->actingAs($this->admin)
            ->getJson('/api/v1/admin/leads?search=509998877')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $fatima->id);

        $this->actingAs($this->admin)
            ->getJson('/api/v1/admin/leads?search='.urlencode('100%'))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $percentLead->id);
    }

    public function test_index_filters_by_single_and_comma_separated_status_source_and_overdue(): void
    {
        $newWhatsapp = Lead::factory()->create([
            'status' => LeadStatus::New,
            'source' => LeadSource::Whatsapp,
            'next_follow_up_at' => now()->addDay(),
        ]);
        $qualifiedOverdue = Lead::factory()->create([
            'status' => LeadStatus::Qualified,
            'source' => LeadSource::Instagram,
            'next_follow_up_at' => now()->subHours(3),
        ]);
        // Won lead with past next_follow_up_at must NOT be overdue
        Lead::factory()->create([
            'status' => LeadStatus::Won,
            'source' => LeadSource::Whatsapp,
            'next_follow_up_at' => now()->subDays(2),
        ]);
        // Lost lead with past next_follow_up_at must NOT be overdue
        Lead::factory()->create([
            'status' => LeadStatus::Lost,
            'source' => LeadSource::Phone,
            'lost_reason' => 'No budget',
            'next_follow_up_at' => now()->subDays(2),
        ]);

        $this->actingAs($this->admin)
            ->getJson('/api/v1/admin/leads?status=new')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $newWhatsapp->id);

        $this->actingAs($this->admin)
            ->getJson('/api/v1/admin/leads?status=new,qualified')
            ->assertOk()
            ->assertJsonCount(2, 'data');

        $this->actingAs($this->admin)
            ->getJson('/api/v1/admin/leads?source=instagram')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $qualifiedOverdue->id);

        $this->actingAs($this->admin)
            ->getJson('/api/v1/admin/leads?overdue=1')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $qualifiedOverdue->id)
            ->assertJsonPath('data.0.is_overdue', true);
    }

    public function test_index_assignee_filter_honours_me_and_unassigned_and_ignores_id_without_leads_assign(): void
    {
        $saraLead = Lead::factory()->assignedTo($this->sales)->create();
        $aliLead = Lead::factory()->assignedTo($this->otherSales)->create();
        $unassignedLead = Lead::factory()->assignedTo(null)->create();

        $this->actingAs($this->sales)
            ->getJson('/api/v1/admin/leads?assignee=me')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $saraLead->id);

        $this->actingAs($this->sales)
            ->getJson('/api/v1/admin/leads?assignee=unassigned')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $unassignedLead->id);

        // Sales passing another user's id: id is NOT honoured (returns visible leads, never Ali's lead)
        $salesWithId = $this->actingAs($this->sales)
            ->getJson("/api/v1/admin/leads?assignee={$this->otherSales->id}")
            ->assertOk();

        $salesIds = collect($salesWithId->json('data'))->pluck('id')->all();
        $this->assertEqualsCanonicalizing([$saraLead->id, $unassignedLead->id], $salesIds);
        $this->assertNotContains($aliLead->id, $salesIds);

        // Admin with leads.assign CAN filter by user id
        $this->actingAs($this->admin)
            ->getJson("/api/v1/admin/leads?assignee={$this->otherSales->id}")
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $aliLead->id);
    }

    public function test_index_sorts_by_created_at_desc_default_next_follow_up_nulls_last_and_estimated_value_desc(): void
    {
        $lowLater = Lead::factory()->create([
            'estimated_value' => 10000,
            'next_follow_up_at' => now()->addDays(3),
            'created_at' => now()->subHours(3),
        ]);
        $highNullFollowUp = Lead::factory()->create([
            'estimated_value' => 90000,
            'next_follow_up_at' => null,
            'created_at' => now()->subHours(2),
        ]);
        $midSoon = Lead::factory()->create([
            'estimated_value' => 50000,
            'next_follow_up_at' => now()->addHour(),
            'created_at' => now()->subHour(),
        ]);

        // Default: -created_at
        $defaultIds = collect($this->actingAs($this->admin)->getJson('/api/v1/admin/leads')->assertOk()->json('data'))
            ->pluck('id')->all();
        $this->assertSame([$midSoon->id, $highNullFollowUp->id, $lowLater->id], $defaultIds);

        // next_follow_up asc nulls last
        $followUpIds = collect($this->actingAs($this->admin)->getJson('/api/v1/admin/leads?sort=next_follow_up')->assertOk()->json('data'))
            ->pluck('id')->all();
        $this->assertSame([$midSoon->id, $lowLater->id, $highNullFollowUp->id], $followUpIds);

        // -estimated_value
        $valueIds = collect($this->actingAs($this->admin)->getJson('/api/v1/admin/leads?sort=-estimated_value')->assertOk()->json('data'))
            ->pluck('id')->all();
        $this->assertSame([$highNullFollowUp->id, $midSoon->id, $lowLater->id], $valueIds);
    }

    public function test_index_pagination_defaults_to_20_and_caps_per_page_at_100(): void
    {
        Lead::factory()->count(22)->create();

        $this->actingAs($this->admin)
            ->getJson('/api/v1/admin/leads')
            ->assertOk()
            ->assertJsonCount(20, 'data')
            ->assertJsonPath('meta.per_page', 20)
            ->assertJsonPath('meta.total', 22)
            ->assertJsonPath('meta.last_page', 2);

        $this->actingAs($this->admin)
            ->getJson('/api/v1/admin/leads?per_page=150')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['per_page']);
    }

    public function test_summary_returns_grouped_status_totals_overdue_due_today_and_won_this_month_scoped_to_visibility(): void
    {
        // Visible to Sara (assigned to Sara + unassigned)
        Lead::factory()->assignedTo($this->sales)->create([
            'status' => LeadStatus::New,
            'estimated_value' => 10000,
            'next_follow_up_at' => now()->subHour(), // overdue + due_today if same day
        ]);
        Lead::factory()->assignedTo(null)->create([
            'status' => LeadStatus::Qualified,
            'estimated_value' => 25000,
            'next_follow_up_at' => now()->endOfDay()->subMinute(), // due_today, not overdue
        ]);
        Lead::factory()->assignedTo($this->sales)->create([
            'status' => LeadStatus::Won,
            'estimated_value' => 40000,
            'updated_at' => now(),
        ]);
        // Won last month -> included in by_status.won, NOT in won_this_month
        $oldWon = Lead::factory()->assignedTo($this->sales)->create([
            'status' => LeadStatus::Won,
            'estimated_value' => 15000,
        ]);
        DB::table('leads')->where('id', $oldWon->id)->update([
            'updated_at' => now()->subMonthNoOverflow()->startOfMonth(),
        ]);

        // Assigned to Ali (hidden from Sara, visible to Admin)
        Lead::factory()->assignedTo($this->otherSales)->create([
            'status' => LeadStatus::Quoted,
            'estimated_value' => 80000,
            'next_follow_up_at' => now()->subDay(),
        ]);

        // Sara summary (4 visible leads)
        $saraSummary = $this->actingAs($this->sales)
            ->getJson('/api/v1/admin/leads/summary')
            ->assertOk();

        $saraSummary->assertJsonPath('data.by_status.new.count', 1)
            ->assertJsonPath('data.by_status.new.value.amount', 10000)
            ->assertJsonPath('data.by_status.new.value.currency', 'AED')
            ->assertJsonPath('data.by_status.contacted.count', 0)
            ->assertJsonPath('data.by_status.qualified.count', 1)
            ->assertJsonPath('data.by_status.qualified.value.amount', 25000)
            ->assertJsonPath('data.by_status.quoted.count', 0)
            ->assertJsonPath('data.by_status.won.count', 2)
            ->assertJsonPath('data.by_status.won.value.amount', 55000)
            ->assertJsonPath('data.by_status.lost.count', 0)
            ->assertJsonPath('data.overdue', 1)
            ->assertJsonPath('data.won_this_month.count', 1)
            ->assertJsonPath('data.won_this_month.value.amount', 40000);

        $this->assertGreaterThanOrEqual(1, $saraSummary->json('data.due_today'));

        // Admin summary includes Ali's quoted overdue lead
        $this->actingAs($this->admin)
            ->getJson('/api/v1/admin/leads/summary')
            ->assertOk()
            ->assertJsonPath('data.by_status.quoted.count', 1)
            ->assertJsonPath('data.by_status.quoted.value.amount', 80000)
            ->assertJsonPath('data.overdue', 2);
    }

    public function test_updating_status_and_assignee_writes_activities_with_meta_in_same_transaction(): void
    {
        $lead = Lead::factory()->assignedTo(null)->create([
            'status' => LeadStatus::New,
        ]);

        $response = $this->actingAs($this->admin)
            ->patchJson("/api/v1/admin/leads/{$lead->id}", [
                'status' => LeadStatus::Qualified->value,
                'assigned_to_id' => $this->sales->id,
            ])
            ->assertOk();

        $response->assertJsonPath('data.status', LeadStatus::Qualified->value)
            ->assertJsonPath('data.assignee.id', $this->sales->id)
            ->assertJsonPath('data.activities_count', 2)
            ->assertJsonCount(2, 'data.activities');

        $activities = collect($response->json('data.activities'));
        $statusActivity = $activities->firstWhere('type', LeadActivityType::StatusChange->value);
        $assignActivity = $activities->firstWhere('type', LeadActivityType::Assignment->value);

        $this->assertNotNull($statusActivity);
        $this->assertSame(['from' => 'new', 'to' => 'qualified'], $statusActivity['meta']);
        $this->assertSame('Amina Admin', $statusActivity['staff_name']);

        $this->assertNotNull($assignActivity);
        $this->assertSame(['from_name' => null, 'to_name' => 'Sara Sales'], $assignActivity['meta']);

        // Updating without changing status or assignee writes no activity
        $this->actingAs($this->admin)
            ->patchJson("/api/v1/admin/leads/{$lead->id}", [
                'interest' => 'Just updating notes',
            ])
            ->assertOk()
            ->assertJsonPath('data.activities_count', 2);
    }

    public function test_marking_lead_lost_requires_lost_reason_and_clears_when_reopened(): void
    {
        $lead = Lead::factory()->assignedTo($this->sales)->create(['status' => LeadStatus::Quoted]);

        $this->actingAs($this->sales)
            ->patchJson("/api/v1/admin/leads/{$lead->id}", [
                'status' => LeadStatus::Lost->value,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['lost_reason']);

        $this->actingAs($this->sales)
            ->patchJson("/api/v1/admin/leads/{$lead->id}", [
                'status' => LeadStatus::Lost->value,
                'lost_reason' => 'Customer went with another vendor',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', LeadStatus::Lost->value)
            ->assertJsonPath('data.lost_reason', 'Customer went with another vendor');

        // Reopening clears lost_reason
        $this->actingAs($this->sales)
            ->patchJson("/api/v1/admin/leads/{$lead->id}", [
                'status' => LeadStatus::Qualified->value,
            ])
            ->assertOk()
            ->assertJsonPath('data.status', LeadStatus::Qualified->value)
            ->assertJsonPath('data.lost_reason', null);
    }

    public function test_marking_lead_won_with_order_number_links_order_and_rejects_unknown_or_non_won(): void
    {
        $order = Order::factory()->create(['number' => 'SH-813434']);
        $lead = Lead::factory()->assignedTo($this->sales)->create(['status' => LeadStatus::Quoted]);

        // order_number rejected if status is not won
        $this->actingAs($this->sales)
            ->patchJson("/api/v1/admin/leads/{$lead->id}", [
                'status' => LeadStatus::Quoted->value,
                'order_number' => 'SH-813434',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['order_number']);

        // Unknown order_number rejected with 422
        $this->actingAs($this->sales)
            ->patchJson("/api/v1/admin/leads/{$lead->id}", [
                'status' => LeadStatus::Won->value,
                'order_number' => 'SH-NOPE99',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['order_number']);

        // Valid order_number with status=won links the order
        $this->actingAs($this->sales)
            ->patchJson("/api/v1/admin/leads/{$lead->id}", [
                'status' => LeadStatus::Won->value,
                'order_number' => 'SH-813434',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', LeadStatus::Won->value)
            ->assertJsonPath('data.order.id', $order->id)
            ->assertJsonPath('data.order.number', 'SH-813434');
    }

    public function test_posting_activity_validates_type_rejects_system_types_and_updates_next_follow_up_at(): void
    {
        $lead = Lead::factory()->assignedTo($this->sales)->create(['next_follow_up_at' => null]);

        // System-only types rejected
        foreach ([LeadActivityType::StatusChange->value, LeadActivityType::Assignment->value, 'invalid'] as $badType) {
            $this->actingAs($this->sales)
                ->postJson("/api/v1/admin/leads/{$lead->id}/activities", [
                    'type' => $badType,
                    'body' => 'Trying to spoof',
                ])
                ->assertUnprocessable()
                ->assertJsonValidationErrors(['type']);
        }

        // Body required
        $this->actingAs($this->sales)
            ->postJson("/api/v1/admin/leads/{$lead->id}/activities", [
                'type' => LeadActivityType::Note->value,
                'body' => '   ',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['body']);

        $followUp = now()->addDays(2)->startOfMinute();

        $res = $this->actingAs($this->sales)
            ->postJson("/api/v1/admin/leads/{$lead->id}/activities", [
                'type' => LeadActivityType::Whatsapp->value,
                'body' => 'Sent catalog PDF on WhatsApp',
                'next_follow_up_at' => $followUp->toIso8601String(),
            ])
            ->assertCreated();

        $res->assertJsonPath('data.type', 'whatsapp')
            ->assertJsonPath('data.body', 'Sent catalog PDF on WhatsApp')
            ->assertJsonPath('data.meta', null)
            ->assertJsonPath('data.staff_name', 'Sara Sales');

        $this->assertSame(
            $followUp->toIso8601String(),
            $lead->fresh()->next_follow_up_at?->toIso8601String()
        );
    }

    public function test_show_returns_lead_with_activities_newest_first_and_resource_shape(): void
    {
        $order = Order::factory()->create(['number' => 'SH-555111']);
        $lead = Lead::factory()->assignedTo($this->sales)->create([
            'status' => LeadStatus::Won,
            'order_id' => $order->id,
        ]);

        $older = LeadActivity::factory()->create([
            'lead_id' => $lead->id,
            'user_id' => $this->sales->id,
            'type' => LeadActivityType::Call,
            'body' => 'First call',
            'created_at' => now()->subHours(2),
        ]);
        $newer = LeadActivity::factory()->create([
            'lead_id' => $lead->id,
            'user_id' => $this->admin->id,
            'type' => LeadActivityType::Meeting,
            'body' => 'Showroom visit',
            'created_at' => now()->subMinute(),
        ]);

        $res = $this->actingAs($this->sales)
            ->getJson("/api/v1/admin/leads/{$lead->id}")
            ->assertOk();

        $res->assertJsonPath('data.id', $lead->id)
            ->assertJsonPath('data.order.number', 'SH-555111')
            ->assertJsonPath('data.activities_count', 2)
            ->assertJsonCount(2, 'data.activities')
            ->assertJsonPath('data.activities.0.id', $newer->id)
            ->assertJsonPath('data.activities.1.id', $older->id);

        $this->assertNotNull($res->json('data.last_activity_at'));
    }

    public function test_converting_form_submission_creates_lead_marks_handled_and_returns_409_on_second_call(): void
    {
        $submission = FormSubmission::factory()->create([
            'type' => FormType::Contact,
            'name' => 'Noura Al Maktoum',
            'email' => 'noura@example.com',
            'phone' => '+971507778899',
            'payload' => [
                'subject' => 'Custom Dining Set',
                'message' => 'Looking for 10-seater travertine table.',
            ],
            'handled_at' => null,
        ]);

        $first = $this->actingAs($this->sales)
            ->postJson("/api/v1/admin/form-submissions/{$submission->id}/lead")
            ->assertCreated();

        $leadId = $first->json('data.id');

        $first->assertJsonPath('data.name', 'Noura Al Maktoum')
            ->assertJsonPath('data.email', 'noura@example.com')
            ->assertJsonPath('data.phone', '+971507778899')
            ->assertJsonPath('data.source', LeadSource::ContactForm->value)
            ->assertJsonPath('data.status', LeadStatus::New->value)
            ->assertJsonPath('data.interest', 'Custom Dining Set — Looking for 10-seater travertine table.')
            ->assertJsonPath('data.form_submission_id', $submission->id)
            ->assertJsonPath('data.assignee.id', $this->sales->id);

        $this->assertNotNull($submission->fresh()->handled_at);
        $this->assertSame($leadId, $submission->fresh()->lead->id);

        // Second call returns 409 with existing lead_id
        $this->actingAs($this->admin)
            ->postJson("/api/v1/admin/form-submissions/{$submission->id}/lead")
            ->assertStatus(409)
            ->assertJsonPath('lead_id', $leadId);
    }

    public function test_soft_delete_requires_leads_delete_and_excludes_from_index_and_summary(): void
    {
        $lead = Lead::factory()->assignedTo($this->sales)->create([
            'status' => LeadStatus::New,
            'estimated_value' => 50000,
        ]);

        // Sales lacks leads.delete -> 403
        $this->actingAs($this->sales)
            ->deleteJson("/api/v1/admin/leads/{$lead->id}")
            ->assertForbidden();

        // Admin has leads.delete -> 204
        $this->actingAs($this->admin)
            ->deleteJson("/api/v1/admin/leads/{$lead->id}")
            ->assertNoContent();

        $this->assertSoftDeleted('leads', ['id' => $lead->id]);

        $this->actingAs($this->admin)
            ->getJson('/api/v1/admin/leads')
            ->assertOk()
            ->assertJsonCount(0, 'data');

        $this->actingAs($this->admin)
            ->getJson('/api/v1/admin/leads/summary')
            ->assertOk()
            ->assertJsonPath('data.by_status.new.count', 0)
            ->assertJsonPath('data.by_status.new.value.amount', 0);
    }

    public function test_index_has_bounded_query_count_and_no_n_plus_one(): void
    {
        $order = Order::factory()->create();

        for ($i = 0; $i < 15; $i++) {
            $lead = Lead::factory()->assignedTo($this->sales)->create([
                'order_id' => $i % 3 === 0 ? $order->id : null,
            ]);
            LeadActivity::factory()->count(2)->create([
                'lead_id' => $lead->id,
                'user_id' => $this->sales->id,
            ]);
        }

        // Prime auth & permission caches
        $this->actingAs($this->admin)->getJson('/api/v1/admin/leads')->assertOk();

        DB::flushQueryLog();
        DB::enableQueryLog();

        $response = $this->actingAs($this->admin)
            ->getJson('/api/v1/admin/leads')
            ->assertOk();

        $queryCount = count(DB::getQueryLog());
        DB::disableQueryLog();

        $response->assertJsonCount(15, 'data');
        $this->assertLessThanOrEqual(
            8,
            $queryCount,
            "Expected bounded O(1) query count on leads index, got {$queryCount}"
        );
    }

    public function test_deleting_a_converted_lead_frees_the_submission_for_a_new_lead(): void
    {
        $submission = FormSubmission::factory()->create(['type' => FormType::Contact, 'name' => 'Huda']);

        $leadId = $this->actingAs($this->admin)
            ->postJson("/api/v1/admin/form-submissions/{$submission->id}/lead")
            ->assertCreated()
            ->json('data.id');

        $this->actingAs($this->admin)->deleteJson("/api/v1/admin/leads/{$leadId}")->assertNoContent();

        $this->actingAs($this->admin)
            ->postJson("/api/v1/admin/form-submissions/{$submission->id}/lead")
            ->assertCreated()
            ->assertJsonPath('data.form_submission_id', $submission->id);
    }

    public function test_moving_a_won_lead_back_clears_the_linked_order(): void
    {
        $order = Order::factory()->create();
        $lead = Lead::factory()->assignedTo($this->sales)->create();

        $this->actingAs($this->sales)
            ->patchJson("/api/v1/admin/leads/{$lead->id}", ['status' => 'won', 'order_number' => $order->number])
            ->assertOk()
            ->assertJsonPath('data.order.id', $order->id);

        $this->actingAs($this->sales)
            ->patchJson("/api/v1/admin/leads/{$lead->id}", ['status' => 'quoted'])
            ->assertOk()
            ->assertJsonPath('data.order', null);
    }
}
