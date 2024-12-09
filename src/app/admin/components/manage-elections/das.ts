import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, FormArray, Validators } from '@angular/forms';
import { Router } from '@angular/router';

// Interfaces for type safety
interface User {
  _id: string;
  name: string;
  identityNumber: string;
}

interface Candidate {
  id?: string;
  name: string;
  identityNumber: string;
  vision?: string;
  mission?: string;
  imageUrl?: string;
  additionalInfo?: { name: string; value: string }[];
}

interface Election {
  name: string;
  description?: string;
  requiredVotes: number;
  accessCode: string;
  status: 'PENDING' | 'ONGOING' | 'COMPLETED';
  startDate: Date;
  endDate: Date;
  candidates: Candidate[];
  voters: { user: string }[];
  newVoters: { name: string; identityNumber: string }[];
}

@Component({
  selector: 'app-election-input',
  templateUrl: './election-input.component.html',
  styleUrls: ['./election-input.component.css']
})
export class ElectionInputComponent implements OnInit {
  // Form groups
  electionForm: FormGroup;
  candidateForm: FormGroup;

  // Component state
  currentStep = 1;
  isDarkMode = false;
  isSubmitting = false;

  // Data arrays
  candidates: Candidate[] = [];
  users: User[] = []; // Populate this with actual user data from your service

  constructor(
    private fb: FormBuilder,
    private router: Router,
    // Inject services for data fetching and submission
    // private electionService: ElectionService,
    // private userService: UserService
  ) {
    this.initializeForms();
  }

  ngOnInit() {
    // Fetch users for voter selection
    this.loadUsers();
  }

  // Form Initialization
  private initializeForms() {
    // Election Form
    this.electionForm = this.fb.group({
      name: ['', [Validators.required, Validators.maxLength(50)]],
      description: [''],
      requiredVotes: [1, [Validators.required, Validators.min(1)]],
      accessCode: ['', Validators.required],
      status: ['PENDING'],
      startDate: ['', Validators.required],
      endDate: ['', Validators.required],
      voters: this.fb.array([]),
      newVoters: this.fb.array([])
    });

    // Candidate Form
    this.candidateForm = this.fb.group({
      name: ['', Validators.required],
      identityNumber: ['', Validators.required],
      vision: [''],
      mission: [''],
      imageUrl: [''],
      additionalInfo: this.fb.array([])
    });
  }

  // Getter for form arrays
  get voters() {
    return this.electionForm.get('voters') as FormArray;
  }

  get newVoters() {
    return this.electionForm.get('newVoters') as FormArray;
  }

  get additionalInfo() {
    return this.candidateForm.get('additionalInfo') as FormArray;
  }

  // Theme Toggle
  toggleTheme() {
    this.isDarkMode = !this.isDarkMode;
  }

  // Navigation Methods
  nextStep() {
    if (this.isStepValid()) {
      this.currentStep = Math.min(this.currentStep + 1, 4);
    }
  }

  previousStep() {
    this.currentStep = Math.max(this.currentStep - 1, 1);
  }

  getStepName() {
    const stepNames = [
      'Election Details',
      'Add Candidates',
      'Manage Voters',
      'Review & Submit'
    ];
    return stepNames[this.currentStep - 1];
  }

  // Step Validation
  isStepValid(): boolean {
    switch (this.currentStep) {
      case 1:
        return this.electionForm.get('name')?.valid &&
               this.electionForm.get('requiredVotes')?.valid &&
               this.electionForm.get('startDate')?.valid &&
               this.electionForm.get('endDate')?.valid;
      case 2:
        return this.candidates.length > 0;
      case 3:
        return this.voters.length + this.newVoters.length > 0;
      case 4:
        return this.electionForm.valid;
      default:
        return false;
    }
  }

  // Candidate Management
  submitCandidate() {
    if (this.candidateForm.valid) {
      const newCandidate: Candidate = {
        ...this.candidateForm.value
      };

      this.candidates.push(newCandidate);
      this.candidateForm.reset();
      this.clearAdditionalInfo();
    }
  }

  deleteCandidate(id: string) {
    this.candidates = this.candidates.filter(candidate => candidate.id !== id);
  }

  // Voter Management
  addVoterFromExisting() {
    this.voters.push(
      this.fb.group({
        user: ['', Validators.required]
      })
    );
  }

  removeVoter(index: number) {
    this.voters.removeAt(index);
  }

  addVoterNew() {
    this.newVoters.push(
      this.fb.group({
        name: ['', Validators.required],
        identityNumber: ['', Validators.required]
      })
    );
  }

  removeNewVoter(index: number) {
    this.newVoters.removeAt(index);
  }

  // Additional Info Management
  addAdditionalInfo() {
    const additionalInfoArray = this.candidateForm.get('additionalInfo') as FormArray;
    additionalInfoArray.push(
      this.fb.group({
        name: [''],
        value: ['']
      })
    );
  }

  removeAdditionalInfo(index: number) {
    const additionalInfoArray = this.candidateForm.get('additionalInfo') as FormArray;
    additionalInfoArray.removeAt(index);
  }

  // Utility Methods
  generateAccessCode() {
    const code = Math.random().toString(36).substring(2, 10).toUpperCase();
    this.electionForm.get('accessCode')?.setValue(code);
  }

  generateUniqueId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  calculateDuration() {
    const start = new Date(this.electionForm.get('startDate')?.value);
    const end = new Date(this.electionForm.get('endDate')?.value);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  formatDate(dateString: string) {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  // Data Loading
  private loadUsers() {
    // Implement user fetching logic
    // Example:
    // this.userService.getUsers().subscribe(
    //   users => this.users = users,
    //   error => console.error('Failed to load users', error)
    // );
  }

  // Save and Submit Methods
  saveDraft() {
    // Implement draft saving logic
    // This could involve storing partial form data in local storage or sending to a backend
    console.log('Saving draft', this.electionForm.value);
  }

  onSubmit() {
    if (this.electionForm.valid) {
      this.isSubmitting = true;

      // Prepare complete election data
      const electionData: Election = {
        ...this.electionForm.value,
        candidates: this.candidates,
        voters: this.voters.value,
        newVoters: this.newVoters.value
      };

      // Implement submission logic
      // Example:
      // this.electionService.createElection(electionData).subscribe(
      //   response => {
      //     this.isSubmitting = false;
      //     this.router.navigate(['/elections']);
      //   },
      //   error => {
      //     this.isSubmitting = false;
      //     // Handle error
      //   }
      // );
    }
  }

  // Go back navigation
  goBack() {
    this.router.navigate(['/elections']);
  }

  // Helper method to clear additional info
  private clearAdditionalInfo() {
    const additionalInfoArray = this.candidateForm.get('additionalInfo') as FormArray;
    while (additionalInfoArray.length !== 0) {
      additionalInfoArray.removeAt(0);
    }
  }
}
