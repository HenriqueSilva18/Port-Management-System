import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ComplementaryTaskService, ComplementaryTask, CategoryDTO } from '../../core/services/complementary-task.service';
import { provideIcons } from '@ng-icons/core';
import { NgIconComponent } from '@ng-icons/core';
import { lucidePlus, lucideFilter, lucideAlertTriangle, lucideCheckCircle, lucideClock, lucideSearch } from '@ng-icons/lucide';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { TaskDialogComponent } from './task-dialog.component';

@Component({
    selector: 'app-manage-complementary-tasks',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        MatDialogModule,
        NgIconComponent
    ],
    providers: [
        provideIcons({ lucidePlus, lucideFilter, lucideAlertTriangle, lucideCheckCircle, lucideClock, lucideSearch })
    ],
    templateUrl: './manage-complementary-tasks.component.html',
    styleUrls: ['./manage-complementary-tasks.component.scss']
})
export class ManageComplementaryTasksComponent implements OnInit {
    tasks: ComplementaryTask[] = [];
    filteredTasks: ComplementaryTask[] = [];
    categories: CategoryDTO[] = [];
    loading = false;

    // Filters
    filterVesselId = '';
    filterStatus = '';

    constructor(
        private taskService: ComplementaryTaskService,
        private dialog: MatDialog
    ) { }

    ngOnInit(): void {
        // In a real app we might load tasks for a specific visit or all active tasks. 
        // For this generic management view, let's assume we search by Vessel ID or load recent.
        // Since the requirement says "Filtering... by vessel", we might start empty or ask for a VVE ID.
        // For demo purposes, let's load categories first.
        this.loadCategories();
    }

    loadCategories(): void {
        this.taskService.getCategories().subscribe(cats => this.categories = cats);
    }

    searchTasks(): void {
        if (!this.filterVesselId) return;

        this.loading = true;
        this.taskService.getTasksByVisit(this.filterVesselId).subscribe({
            next: (data) => {
                this.tasks = data;
                this.applyFilters();
                this.loading = false;
            },
            error: (err) => {
                console.error(err);
                this.loading = false;
            }
        });
    }

    applyFilters(): void {
        this.filteredTasks = this.tasks.filter(t => {
            const matchStatus = this.filterStatus ? t.status === this.filterStatus : true;
            return matchStatus;
        });
    }

    openCreateModal(): void {
        const dialogRef = this.dialog.open(TaskDialogComponent, {
            width: '500px'
        });

        dialogRef.afterClosed().subscribe(result => {
            if (result) {
                // Refresh list if task created
                if (this.filterVesselId) {
                    this.searchTasks();
                } else {
                    // If we are not filtering, we can't show the new task unless we implement a "recent" list.
                    // For now, prompt the user to search.
                    this.tasks.push(result); // Optimistic add to local list for feedback
                    this.applyFilters();
                }
            }
        });
    }

    getStatusColor(status: string): string {
        switch (status) {
            case 'Ongoing': return 'bg-blue-100 text-blue-800 border-blue-200';
            case 'Completed': return 'bg-green-100 text-green-800 border-green-200';
            case 'Cancelled': return 'bg-red-100 text-red-800 border-red-200';
            default: return 'bg-gray-100 text-gray-800 border-gray-200';
        }
    }

    isImpacting(task: ComplementaryTask): boolean {
        return task.status === 'Ongoing' && task.impact === 'Suspend';
    }
}
