import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import {
  FormArray,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ElectionService } from '../../../core/services/election.service';
import { UserService } from '../../../core/services/user.service';
import { Election } from '../../../core/models/election.model';
import { AuthService } from '../../../core/services/auth.service';
import { finalize, takeUntil } from 'rxjs/operators';
import { Subject, Observable, forkJoin } from 'rxjs';

@Component({
  selector: 'app-manage-elections',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './manage-elections.component.html',
  styleUrl: './manage-elections.component.scss',
  providers: [DatePipe],
})
export class ManageElectionsComponent implements OnInit {
  electionForm!: FormGroup;
  candidateForm!: FormGroup;
  votersForm!: FormGroup;
  electionId: string | null = null;
  election: any;
  users: any[] = [];
  existingVoters: any[] = [];
  currentElection: Election | null = null;
  isDarkMode: boolean = false;
  currentStep = 0; // Changed initial step to 1
  isSubmitting = false;
  candidates: any[] = []; // Added candidates array
  currentCandidates: any[] = []; // Added candidates array
  newCandidate: any[] = []; // Added candidates array
  isLoading: boolean = false; // Untuk menampilkan loading state
  private destroy$ = new Subject<void>();
  maxVoters = 100;
  authToken : any;


  constructor(
    private fb: FormBuilder,
    private electionService: ElectionService,
    private userService: UserService,
    private router: Router,
    private datePipe: DatePipe,
    private AuthService: AuthService,
    private route: ActivatedRoute
  ) {
    this.initializeForms();
  }

  ngOnInit(): void {
    // this.loadUsers();
    this.loadThemePreference();
    this.authToken = this.AuthService.getAuthToken();
    this.route.paramMap.subscribe((params) => {
      this.electionId = params.get('id');
      if (this.electionId) {
        this.getElectionData(this.electionId);
      }
    });
    this.route.params
    .pipe(takeUntil(this.destroy$))
    .subscribe(params => {
      this.electionId = params['id'];
      this.fetchUsers();
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initializeForms(): void {
    this.createElectionForm();
    this.createCandidateForm();
    this.createVotersForm();
  }

  private createElectionForm(): void {
    this.electionForm = this.fb.group({
      name: ['', [Validators.required, Validators.maxLength(50)]],
      requiredVotes: ['', [Validators.required, Validators.min(1)]],
      description: [''],
      accessCode: ['', Validators.required],
      status: ['PENDING'],
      startDate: ['', Validators.required],
      endDate: ['', Validators.required],
      candidates: this.fb.array([]),
      voters: this.fb.array([]),
    });
  }

  private createCandidateForm(): void {
    this.candidateForm = this.fb.group({
      name: [''],
      identityNumber: [''],
      vision: [''],
      mission: [''],
      imageUrl: [''],
      additionalInfo: this.fb.array([]),
      voters: this.fb.array([]),
    });
  }

  private createVotersForm(): void {
    this.votersForm = this.fb.group({
      voters: this.fb.array([]),
      newVoters: this.fb.array([])
    });
  }

  // Form getters
  getElectionData(id: string) {
    const authToken = this.AuthService.getAuthToken();

    this.electionService.getElectionById(id, authToken).subscribe(
      (data: any) => {
        this.election = data;

        if (this.election.data.election.voters) {

          this.fetchExistingVoters(this.election.data.election.voters);
        }
        // Populate the form fields with the retrieved election data
        this.populateForm();
      },
      (error: any) => {
        console.error('Error retrieving election data:', error);
      }
    );
  }

  populateForm() {
    // Assign the retrieved election data to the form fields
    console.log(this.election);
    const startDate = new Date(this.election.data.election.startDate);
    const endDate = new Date(this.election.data.election.endDate);

    this.electionForm.patchValue({
      name: this.election.data.election.name,
      requiredVotes: this.election.data.election.requiredVotes,
      description: this.election.data.election.description,
      accessCode: this.election.data.election.accessCode,
      startDate: startDate.toISOString().slice(0, 16), // yyyy-MM-ddTHH:mm
      endDate: endDate.toISOString().slice(0, 16), // yyyy-MM-ddTHH:mm
      // ... other form fields
    });
    this.currentCandidates = this.election.data.election.candidates;
    this.candidates = this.election.data.election.candidates;
  }

  get electionCandidates(): FormArray {
    return this.electionForm.get('candidates') as FormArray;
  }

  get additionalInfo(): FormArray {
    return this.candidateForm.get('additionalInfo') as FormArray;
  }

  // Navigation methods
  nextStep(): void {
    if (this.isStepValid()) {
      this.currentStep++;
    }
  }

  previousStep(): void {
    if (this.currentStep > 1) {
      this.currentStep--;
    }
  }

  isStepValid(): boolean {
    switch (this.currentStep) {
      case 1:
        return this.isBasicInfoValid();
      case 2:
        return this.candidates.length > 0;
      case 3:
        return this.existingVoters.length > 0;
      default:
        return true;
    }
  }

  private isBasicInfoValid(): boolean {
    const requiredFields = [
      'name',
      'requiredVotes',
      'accessCode',
      'startDate',
      'endDate',
    ];
    return requiredFields.every((field) => this.electionForm.get(field)?.valid);
  }

  // Voter management
  // Getters untuk FormArray
  get voters(): FormArray {
    return this.votersForm.get('voters') as FormArray;
  }

  get newVoters(): FormArray {
    return this.votersForm.get('newVoters') as FormArray;
  }

  // Helper untuk mendapatkan controls
  getVotersControls() {
    return (this.votersForm.get('voters') as FormArray).controls;
  }

  getNewVotersControls() {
    return (this.votersForm.get('newVoters') as FormArray).controls;
  }

  getTotalVoters(): number {
    return this.existingVoters.length;
  }

  fetchExistingVoters(voterIds: string[]): void {

    if (!voterIds.length) return;


    const uniqueVoterIds = [...new Set(voterIds)]; // Remove duplicates
    const requests: Observable<any>[] = uniqueVoterIds.map(id =>
      this.userService.getUserById(id, this.authToken)
    );


    forkJoin(requests)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (voters: any[]) => {
          this.existingVoters = voters.filter(voter => voter); // Remove null values
          console.log("exciteing", this.existingVoters);

        },
        error: (error) => {
          console.error('Error fetching existing voters:', error);
          this.handleError('Failed to load existing voters');
        }
      });
  }

  // Method helper untuk mendapatkan semua voters (existing + new + form)
  getAllVoters(): any[] {
    return [
      ...this.existingVoters,
      ...this.getVotersControls().map(control => {
        const user = this.getUserById(control.get('user')?.value);
        return user || null;
      }).filter(user => user),
      ...this.getNewVotersControls().map(control => ({
        name: control.get('name')?.value,
        identityNumber: control.get('identityNumber')?.value,
        isNew: true
      }))
    ];
  }

  addVoterFromExisting(): void {
    if (this.getTotalVoters() >= this.maxVoters) return;

    const voterGroup = this.fb.group({
      user: ['', Validators.required]
    });

    (this.votersForm.get('voters') as FormArray).push(voterGroup);
  }

  addNewVoter(): void {
    if (this.getTotalVoters() >= this.maxVoters) return;

    const newVoterGroup = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      identityNumber: ['', [Validators.required, Validators.pattern(/^\d{5,20}$/)]]
    });

    (this.votersForm.get('newVoters') as FormArray).push(newVoterGroup);
  }

  removeVoter(index: number): void {
    (this.votersForm.get('voters') as FormArray).removeAt(index);
  }

  removeNewVoter(index: number): void {
    (this.votersForm.get('newVoters') as FormArray).removeAt(index);
  }

  fetchUsers(): void {
    this.isLoading = true;
    const authToken = this.AuthService.getAuthToken();
    this.userService.getUsers(authToken)
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => this.isLoading = false)
      )
      .subscribe({
        next: (response: any) => {
          // Memastikan response.data adalah array
          if (Array.isArray(response.data)) {
            this.users = response.data;
          } else if (Array.isArray(response)) {
            this.users = response;
          } else {
            console.error('Unexpected users data format:', response);
            this.users = [];
          }
        },
        error: (error) => {
          console.error('Error fetching users:', error);
          this.users = [];
        }
      });
  }

  getUserById(id: string) {
    if (!Array.isArray(this.users)) {
      console.error('this.users is not an array:', this.users);
      return undefined;
    }
    return this.users.find(user => user._id === id);
  }

  isFormValid(): boolean {
    return this.votersForm.valid &&
           this.getTotalVoters() <= this.maxVoters;
  }

  private mergeVotersData(): any[] {
    const voters: any[] = [];

    // Process existing voters
    this.getVotersControls().forEach(control => {
      const userId = control.get('user')?.value;
      const user = this.getUserById(userId);
      if (user) {
        voters.push({
          isNew: false,
          identityNumber: user.identityNumber,
          name: user.name,
          userId: user._id
        });
      }
    });

    // Process new voters
    this.getNewVotersControls().forEach(control => {
      if (control.valid) {
        voters.push({
          isNew: true,
          name: control.get('name')?.value?.trim(),
          identityNumber: control.get('identityNumber')?.value
        });
      }
    });

    return voters;
  }

  submitVoters(): void {
    if (!this.isFormValid() || !this.electionId) {
      return;
    }

    const voters = this.mergeVotersData();
    if (voters.length === 0) {
      this.handleError('Please add at least one voter');
      return;
    }

    this.isLoading = true;


    this.electionService.submitVoters(this.electionId, voters, this.authToken)
      .pipe(
        finalize(() => {
          this.isLoading = false;
        }),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: () => {
          this.handleSuccess('Voters have been added successfully');
          this.resetForm();
          if (this.electionId) {
            this.getElectionData(this.electionId)
          }
        },
        error: (error) => {
          console.error('Error submitting voters:', error);
          this.handleError('Failed to submit voters');
        }
      });
  }

  private resetForm(): void {
    this.votersForm.reset();
    while (this.voters.length) {
      this.voters.removeAt(0);
    }
    while (this.newVoters.length) {
      this.newVoters.removeAt(0);
    }
  }

  private handleError(message: string): void {
    console.error(message);
    // Implement your error notification here
  }

  private handleSuccess(message: string): void {
    console.log(message);
    // Implement your success notification here
  }

  // Candidate management
  addAdditionalInfo(): void {
    const infoGroup = this.fb.group({
      name: ['', Validators.required],
      value: ['', Validators.required],
    });
    this.additionalInfo.push(infoGroup);
  }

  removeAdditionalInfo(index: number): void {
    this.additionalInfo.removeAt(index);
  }

  // Fungsi untuk menghapus kandidat
  deleteCandidate(candidateId: string): void {
    if (this.electionId) {
      const authToken = this.AuthService.getAuthToken();
      this.electionService
        .deleteCandidate(this.electionId, candidateId, authToken)
        .subscribe(
          (response) => {
            console.log('Candidate deleted successfully:', response);
            // Setelah berhasil menghapus, kita hapus dari array candidates di frontend
            this.candidates = this.candidates.filter(
              (candidate) => candidate._id !== candidateId
            );
          },
          (error) => {
            console.error('Error deleting candidate:', error);
          }
        );
      this.getElectionData(this.electionId);
    }
  }

  // Form submission
  submitCandidate(): void {
    if (this.electionForm.valid) {
      const newCandidate = this.candidateForm.value;
      console.log('New Candidate:', newCandidate);
      console.log('Old Candidate:', this.candidates);

      // Check if candidates array has non-FormGroup objects, convert them to FormGroup
      // this.candidates = this.candidates.map((candidate) => {
      //   return candidate instanceof FormGroup
      //     ? candidate
      //     : this.fb.group(candidate);
      // });



      // Menambahkan kandidat baru ke electionForm
      const candidateGroup = newCandidate; // Membuat FormGroup dari candidateForm
      this.candidates.push(candidateGroup);

      // Menampilkan nilai dari semua kandidat
      console.log(
        'Current Candidates:',
        this.candidates.map((candidate) => candidate.value)
      );

      this.isSubmitting = true;
      const formData = {
        ...this.electionForm.value,
        candidates: this.candidates, // Hanya nilai yang dikirim
      };

      this.electionService
        .updateElection(this.electionId, formData, this.authToken)
        .subscribe({
          next: (response) => {
            console.log('Election Update successfully:', response);
            if (this.electionId) {
              this.getElectionData(this.electionId);
            }
          },
          error: (error) => {
            console.error('Error Update election:', error);
            this.isSubmitting = false;
          },
          complete: () => (this.isSubmitting = false),
        });
    }
  }

  // Helper methods
  generateAccessCode(): void {
    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    this.electionForm.patchValue({ accessCode: code });
  }

  formatDate(date: string): string {
    return this.datePipe.transform(date, 'MMM d, y, h:mm a') || '';
  }

  calculateDuration(): number {
    const start = new Date(this.electionForm.get('startDate')?.value);
    const end = new Date(this.electionForm.get('endDate')?.value);
    return Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  }

  getStepName(): string {
    const steps = {
      1: 'Basic Information',
      2: 'Add Candidates',
      3: 'Manage Voters',
      4: 'Review & Submit',
    };
    return steps[this.currentStep as keyof typeof steps] || '';
  }

  // Theme management
  toggleTheme(): void {
    this.isDarkMode = !this.isDarkMode;
    localStorage.setItem('isDarkMode', JSON.stringify(this.isDarkMode));
    document.documentElement.classList.toggle('dark', this.isDarkMode);
  }

  loadThemePreference(): void {
    const darkMode = localStorage.getItem('isDarkMode');
    this.isDarkMode = darkMode ? JSON.parse(darkMode) : false;
    document.documentElement.classList.toggle('dark', this.isDarkMode);
  }

  // Data loading
  // private loadUsers(): void {
  //   this.userService.getUsers().subscribe({
  //     next: (users) => (this.users = users),
  //     error: (error) => console.error('Error loading users:', error),
  //   });
  // }

  saveDraft(): void {
    if (this.electionForm.valid) {
      console.log('bisa');
      console.log("current candidate", this.currentCandidates);


      const draftData = {
        ...this.electionForm.value,
        candidates: this.currentCandidates,

      };
      console.log(draftData);

      const authToken = this.AuthService.getAuthToken();
      if (!this.electionId) {
        this.electionService.createElection(draftData, authToken).subscribe({
          next: (response) => {
            console.log('Draft saved successfully:', response);
            this.electionId = response['data'].election._id; // response.data._id
            this.currentStep = 2;
            this.router.navigate(['/admin/manage', this.electionId]);
          },
          error: (error) => console.error('Error saving draft:', error),
        });
      } else {
        this.electionService.updateElection(this.electionId, draftData, authToken).subscribe({
          next: (response) => {
            console.log('Draft saved successfully:', response);
            this.electionId = response['data'].election._id; // response.data._id
            this.currentStep = 2;
            this.router.navigate(['/admin/manage', this.electionId]);
          },
          error: (error) => console.error('Error saving draft:', error),
        });
      }
    }
  }

  goBack(): void {
    this.router.navigate(['/admin']);
  }

  submitElection(): void {
    this.router.navigate(['/admin']);
  }
}
